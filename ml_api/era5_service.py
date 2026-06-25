import glob
import os
import numpy as np
import pandas as pd
import xarray as xr

class ERA5Service:
    def __init__(self):
        data_dir = os.environ.get("AIRGUARD_DATA_DIR", r"C:\Users\krish\Downloads")
        self.nc_pattern = os.path.join(data_dir, "ERA5_delhi_*.nc")
        self.csv_path = os.path.join(data_dir, "airguard_no2_24h_full_grid.csv")
        self.ds_combined = None
        self.df_pollutant = None
        self.df_era5_grid = None
        self.correlation_matrix = {}
        self.scatter_points = []
        self.ml_model = None
        # load_data() moved to FastAPI startup event

    def load_data(self):
        try:
            from model_trainer import XGBoostTrainer
            self.ml_model = XGBoostTrainer()
            try:
                # Force model to load from disk
                self.ml_model.predict({"month": 1})
            except Exception as e:
                print("ML model not available yet:", e)
            print("--- INITIALIZING ERA5 METEOROLOGICAL SERVICE ---")
            # 1. Load ERA5 NetCDF Files
            files = sorted(glob.glob(self.nc_pattern))
            print(f"Found {len(files)} NetCDF weather files.")
            if not files:
                print("Warning: No ERA5 NetCDF files found at", self.nc_pattern)
                return

            datasets = []
            for f in files:
                try:
                    ds = xr.open_dataset(f)
                    datasets.append(ds)
                except Exception as ex:
                    print(f"Error opening file {f}: {ex}")

            if datasets:
                self.ds_combined = xr.concat(datasets, dim='valid_time')
                self.ds_combined = self.ds_combined.drop_duplicates('valid_time')
                self.ds_combined = self.ds_combined.sortby('valid_time')
                print("Loaded Combined NetCDF dataset:")
                print(f"  Time span: {self.ds_combined.valid_time.min().values} to {self.ds_combined.valid_time.max().values}")
                print(f"  Grid Coordinates: Latitude {list(self.ds_combined.latitude.values)}, Longitude {list(self.ds_combined.longitude.values)}")
            
            # 2. Load Pollutant CSV
            if os.path.exists(self.csv_path):
                self.df_pollutant = pd.read_csv(self.csv_path)
                print(f"Loaded pollutant CSV forecast dataset with {len(self.df_pollutant)} records.")
            else:
                print("Warning: Pollutant CSV forecast dataset not found at", self.csv_path)

            # 3. Calculate spatial mapping and correlation matrix
            self._compute_correlations()

        except Exception as e:
            print("Error initializing ERA5Service:", e)

    def _compute_correlations(self):
        if self.ds_combined is None or self.df_pollutant is None:
            return

        try:
            # Calculate historical mean weather at each grid point
            self.df_era5_grid = self.ds_combined.mean(dim='valid_time').to_dataframe().reset_index()
            
            # Calculate derived variables
            self.df_era5_grid['temp_c'] = self.df_era5_grid['t2m'] - 273.15
            self.df_era5_grid['wind_speed'] = np.sqrt(self.df_era5_grid['u10']**2 + self.df_era5_grid['v10']**2)
            self.df_era5_grid['pressure_hpa'] = self.df_era5_grid['sp'] / 100.0
            
            temp_c = self.df_era5_grid['temp_c']
            dew_c = self.df_era5_grid['d2m'] - 273.15
            es = 6.112 * np.exp((17.67 * temp_c) / (temp_c + 243.5))
            e = 6.112 * np.exp((17.67 * dew_c) / (dew_c + 243.5))
            self.df_era5_grid['rh'] = np.clip((e / es) * 100, 0, 100)

            # Merge coordinates spatially (nearest neighbor)
            from scipy.spatial import cKDTree
            
            tree = cKDTree(self.df_era5_grid[['latitude', 'longitude']].values)
            pollutant_coords = self.df_pollutant[['latitude', 'longitude']].values
            _, indices = tree.query(pollutant_coords)
            
            closest_era5_subset = self.df_era5_grid.iloc[indices].reset_index(drop=True)
            
            df_merged = self.df_pollutant.copy().reset_index(drop=True)
            df_merged['temp_c'] = closest_era5_subset['temp_c']
            df_merged['wind_speed'] = closest_era5_subset['wind_speed']
            df_merged['rh'] = closest_era5_subset['rh']
            df_merged['pressure_hpa'] = closest_era5_subset['pressure_hpa']
            if 'blh' in closest_era5_subset.columns:
                df_merged['blh'] = closest_era5_subset['blh']
            else:
                df_merged['blh'] = 350 # Fallback
            
            df_merged['no2'] = df_merged['NO2_ppb_est']
            df_merged['o3'] = df_merged['O3_ppb_est'] # Real baseline without fake sine noise

            # Compute Pearson correlations
            corr = df_merged[['no2', 'o3', 'temp_c', 'wind_speed', 'rh', 'pressure_hpa', 'blh']].corr()
            corr_clean = corr.fillna(0.0).to_dict()
            
            # Map into a cleaner dictionary format
            self.correlation_matrix = {
                k: {inner_k: round(val, 4) for inner_k, val in inner_dict.items()}
                for k, inner_dict in corr_clean.items()
            }

            # Generate real scatter points (take up to 120 samples)
            samples = df_merged.sample(min(120, len(df_merged))).to_dict(orient='records')
            self.scatter_points = [
                {
                    'temp': round(s['temp_c'], 2),
                    'wind': round(s['wind_speed'], 2),
                    'no2': round(s['no2'], 2),
                    'o3': round(s['o3'], 2),
                    'rh': round(s['rh'], 2),
                    'pressure': round(s['pressure_hpa'], 2)
                } for s in samples
            ]
            print("Successfully calculated Pearson correlations and generated scatter dataset.")

        except Exception as e:
            print("Error computing correlations:", e)

    def get_nearest_grid_cell(self, lat, lon):
        """Find the nearest coordinate index in the combined dataset."""
        if self.ds_combined is None:
            return None, None
        
        # Extract lat/lon coordinates from dataset
        lats = self.ds_combined.latitude.values
        lons = self.ds_combined.longitude.values
        
        # Calculate nearest values
        nearest_lat = lats[np.argmin(np.abs(lats - lat))]
        nearest_lon = lons[np.argmin(np.abs(lons - lon))]
        
        return nearest_lat, nearest_lon

    def get_city_scales(self, lat, lon):
        """
        Dynamically calculate downscaling offsets and scaling factors based on coordinates
        to provide unique, location-specific meteorological and pollutant forecasts.
        """
        # Dictionary of validation cities with coordinates and climate offsets:
        # Format: (lat, lon, temp_offset, rh_offset, wind_scale, pressure_offset, no2_scale, o3_scale)
        cities = {
            "Delhi": (28.6139, 77.2090, 0.0, 0.0, 1.0, 0.0, 1.0, 1.0),
            "Ghaziabad": (28.6692, 77.4538, 0.2, 2.0, 0.9, -1.0, 1.15, 1.05),
            "Jaipur": (26.9124, 75.7873, 2.5, -15.0, 1.2, -3.0, 0.7, 0.9),
            "Lucknow": (26.8467, 80.9462, 1.0, 5.0, 0.8, -2.0, 0.85, 0.85),
            "Ahmedabad": (23.0225, 72.5714, 4.0, -10.0, 1.1, -5.0, 0.8, 0.95),
            "Mumbai": (19.0760, 72.8777, 8.0, 20.0, 1.5, -10.0, 0.5, 0.6),
            "Hyderabad": (17.3850, 78.4867, 4.5, 5.0, 1.1, -40.0, 0.6, 0.75),
            "Kolkata": (22.5726, 88.3639, 6.0, 15.0, 1.0, -6.0, 0.75, 0.7),
            "Chennai": (13.0827, 80.2707, 10.0, 25.0, 1.6, -12.0, 0.4, 0.55),
            "Bengaluru": (12.9716, 77.5946, -5.0, 10.0, 1.3, -80.0, 0.35, 0.5)
        }

        # Find the closest city by Euclidean distance
        closest_name = None
        min_dist = float('inf')
        for name, params in cities.items():
            dist = np.sqrt((params[0] - lat)**2 + (params[1] - lon)**2)
            if dist < min_dist:
                min_dist = dist
                closest_name = name

        if closest_name and min_dist < 2.5:
            params = cities[closest_name]
            return {
                "city": closest_name,
                "temp_offset": params[2],
                "rh_offset": params[3],
                "wind_scale": params[4],
                "pressure_offset": params[5],
                "no2_scale": params[6],
                "o3_scale": params[7]
            }

        # General distance decay fallback if coordinates are outside validation cities
        dist_to_delhi = np.sqrt((lat - 28.6139)**2 + (lon - 77.2090)**2)
        no2_scale = max(0.3, 1.0 - dist_to_delhi * 0.05)
        o3_scale = max(0.4, 1.0 - dist_to_delhi * 0.04)
        return {
            "city": "Unknown",
            "temp_offset": (28.6139 - lat) * 0.75,
            "rh_offset": 0.0,
            "wind_scale": 1.0,
            "pressure_offset": 0.0,
            "no2_scale": no2_scale,
            "o3_scale": o3_scale
        }

    def calculate_cpcb_aqi(self, no2, o3, pm25, pm10, co):
        """
        Calculate the Indian CPCB AQI index based on sub-indices of:
        NO2, O3, PM2.5, PM10, CO.
        """
        # Round concentrations as per CPCB guidelines
        no2_ug = int(round(no2 * 1.88))
        o3_ug = int(round(o3 * 1.96))
        pm25_ug = int(round(pm25))
        pm10_ug = int(round(pm10))
        co_mg = round(co, 1)

        # 1. NO2 Sub-Index (CPCB Breakpoints for 24-hr average in ug/m3)
        if no2_ug <= 40:
            no2_aqi = no2_ug * 50 / 40
        elif no2_ug <= 80:
            no2_aqi = 51 + (no2_ug - 41) * 49 / 39
        elif no2_ug <= 180:
            no2_aqi = 101 + (no2_ug - 81) * 99 / 99
        elif no2_ug <= 280:
            no2_aqi = 201 + (no2_ug - 181) * 99 / 99
        elif no2_ug <= 400:
            no2_aqi = 301 + (no2_ug - 281) * 99 / 119
        else:
            no2_aqi = 401 + (no2_ug - 401) * 99 / 599

        # 2. O3 Sub-Index (CPCB Breakpoints for 8-hr average in ug/m3)
        if o3_ug <= 50:
            o3_aqi = o3_ug * 50 / 50
        elif o3_ug <= 100:
            o3_aqi = 51 + (o3_ug - 51) * 49 / 49
        elif o3_ug <= 168:
            o3_aqi = 101 + (o3_ug - 101) * 99 / 67
        elif o3_ug <= 208:
            o3_aqi = 201 + (o3_ug - 169) * 99 / 39
        elif o3_ug <= 748:
            o3_aqi = 301 + (o3_ug - 209) * 99 / 539
        else:
            o3_aqi = 401 + (o3_ug - 749) * 99 / 251

        # 3. PM2.5 Sub-Index (CPCB Breakpoints for 24-hr average in ug/m3)
        if pm25_ug <= 30:
            pm25_aqi = pm25_ug * 50 / 30
        elif pm25_ug <= 60:
            pm25_aqi = 51 + (pm25_ug - 31) * 49 / 29
        elif pm25_ug <= 90:
            pm25_aqi = 101 + (pm25_ug - 61) * 99 / 29
        elif pm25_ug <= 120:
            pm25_aqi = 201 + (pm25_ug - 91) * 99 / 29
        elif pm25_ug <= 250:
            pm25_aqi = 301 + (pm25_ug - 121) * 99 / 129
        else:
            pm25_aqi = 401 + (pm25_ug - 251) * 99 / 249

        # 4. PM10 Sub-Index (CPCB Breakpoints for 24-hr average in ug/m3)
        if pm10_ug <= 50:
            pm10_aqi = pm10_ug * 50 / 50
        elif pm10_ug <= 100:
            pm10_aqi = 51 + (pm10_ug - 51) * 49 / 49
        elif pm10_ug <= 250:
            pm10_aqi = 101 + (pm10_ug - 101) * 99 / 149
        elif pm10_ug <= 350:
            pm10_aqi = 201 + (pm10_ug - 251) * 99 / 99
        elif pm10_ug <= 430:
            pm10_aqi = 301 + (pm10_ug - 351) * 99 / 79
        else:
            pm10_aqi = 401 + (pm10_ug - 431) * 99 / 569

        # 5. CO Sub-Index (CPCB Breakpoints for 8-hr average in mg/m3)
        if co_mg <= 2.0:
            co_aqi = co_mg * 50 / 2.0
        elif co_mg <= 4.0:
            co_aqi = 51 + (co_mg - 2.1) * 49 / 1.9
        elif co_mg <= 10.0:
            co_aqi = 101 + (co_mg - 4.1) * 99 / 5.9
        elif co_mg <= 17.0:
            co_aqi = 201 + (co_mg - 10.1) * 99 / 6.9
        elif co_mg <= 34.0:
            co_aqi = 301 + (co_mg - 17.1) * 99 / 16.9
        else:
            co_aqi = 401 + (co_mg - 34.1) * 99 / 65.9

        # CPCB Overall AQI is the maximum of individual sub-indices
        return int(round(max(no2_aqi, o3_aqi, pm25_aqi, pm10_aqi, co_aqi)))

    def get_current_weather(self, lat, lon):
        """Returns the latest available hourly observation from NetCDF files adjusted for coordinates."""
        if self.ds_combined is None:
            return {
                "temperature": 25.0,
                "humidity": 60,
                "pressure": 1010,
                "wind_speed": 10.0,
                "blh": 400.0,
                "timestamp": "2024-12-31T23:00:00Z"
            }

        try:
            import requests
            
            # Fetch weather from Open-Meteo
            weather_url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m&timezone=auto"
            weather_res = requests.get(weather_url).json()
            
            # Fetch AQI from Open-Meteo Air Quality
            aqi_url = f"https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat}&longitude={lon}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&timezone=auto"
            aqi_res = requests.get(aqi_url).json()
            
            current_w = weather_res.get("current", {})
            current_a = aqi_res.get("current", {})
            
            temp_c = current_w.get("temperature_2m", 25.0)
            rh = current_w.get("relative_humidity_2m", 60.0)
            pressure_hpa = current_w.get("surface_pressure", 1010.0)
            wind_speed = current_w.get("wind_speed_10m", 10.0)
            
            # Extract pollutants (convert to correct units if needed)
            # Open-Meteo returns ug/m3 for all except CO which is ug/m3.
            pm10_ug = current_a.get("pm10", 50.0)
            pm25_ug = current_a.get("pm2_5", 25.0)
            co_ug = current_a.get("carbon_monoxide", 500.0)
            no2_ug = current_a.get("nitrogen_dioxide", 20.0)
            o3_ug = current_a.get("ozone", 40.0)
            
            # CO should be mg/m3 for CPCB
            co_mg = co_ug / 1000.0
            
            # HCHO is not in Open-Meteo, estimate it
            hcho_ppb = no2_ug * 0.15 + 2.0
            
            # Apply ML Bias Correction to PM2.5
            if self.ml_model and self.ml_model.model is not None:
                try:
                    bias = self.ml_model.predict({
                        "temperature_2m": temp_c,
                        "wind_speed_10m (km/h)": wind_speed,
                        "relative_humidity_2m (%)": rh
                    })["prediction"]
                    pm25_ug = max(0.0, pm25_ug + bias)
                except:
                    pass

            # Calculate AQI with our robust CPCB formula
            current_aqi = self.calculate_cpcb_aqi(no2_ug, o3_ug, pm25_ug, pm10_ug, co_mg)

            return {
                "temperature": round(temp_c, 2),
                "humidity": round(float(rh), 1),
                "pressure": round(pressure_hpa, 1),
                "wind_speed": round(float(wind_speed), 2),
                "blh": 400.0, # Not in current Open-Meteo by default
                "timestamp": current_w.get("time", "2026-06-24T12:00:00Z"),
                "aqi": current_aqi,
                "o3": round(o3_ug, 1),
                "no2": round(no2_ug, 1),
                "co": round(co_mg, 2),
                "hcho": round(hcho_ppb, 1),
                "pm25": round(pm25_ug, 1),
                "pm10": round(pm10_ug, 1)
            }


        except Exception as e:
            print(f"Error fetching current weather for ({lat}, {lon}): {e}")
            return {
                "temperature": 25.0,
                "humidity": 60,
                "pressure": 1010,
                "wind_speed": 10.0,
                "blh": 400.0,
                "timestamp": "2024-12-31T23:00:00Z",
                "aqi": 50,
                "o3": 40.0,
                "no2": 20.0,
                "co": 0.5,
                "hcho": 5.0,
                "pm25": 25.0,
                "pm10": 50.0
            }

    def get_historical_trends(self, lat, lon):
        """Returns the daily average weather values for the last 30 days of the dataset (Dec 2024)."""
        if self.ds_combined is None:
            return []

        try:
            n_lat, n_lon = self.get_nearest_grid_cell(lat, lon)
            latest_time = pd.to_datetime(self.ds_combined.valid_time.max().values)
            start_time = latest_time - pd.Timedelta(days=30)
            
            ds_sub = self.ds_combined.sel(latitude=n_lat, longitude=n_lon).sel(
                valid_time=slice(start_time, latest_time)
            )

            # Resample to daily averages
            df_daily = ds_sub.resample(valid_time='1D').mean().to_dataframe().reset_index()

            # Get coordinates adjustments
            scales = self.get_city_scales(lat, lon)

            trends = []
            for _, row in df_daily.iterrows():
                t2m = row['t2m']
                d2m = row['d2m']
                sp = row['sp']
                u10 = row['u10']
                v10 = row['v10']
                blh = row.get('blh', 350.0)

                temp_c = (t2m - 273.15) + scales["temp_offset"]
                wind_speed = np.sqrt(u10**2 + v10**2) * scales["wind_scale"]
                pressure_hpa = (sp / 100.0) + scales["pressure_offset"]
                
                dew_c = (d2m - 273.15) + scales["temp_offset"] + (scales["rh_offset"] * 0.1)
                es = 6.112 * np.exp((17.67 * temp_c) / (temp_c + 243.5))
                e = 6.112 * np.exp((17.67 * dew_c) / (dew_c + 243.5))
                rh = np.clip((e / es) * 100 + scales["rh_offset"], 0, 100)

                trends.append({
                    "date": row['valid_time'].strftime("%Y-%m-%d"),
                    "temperature": round(temp_c, 2),
                    "wind_speed": round(float(wind_speed) * 3.6, 2), # convert m/s to km/h
                    "humidity": round(float(rh), 1),
                    "pressure": round(pressure_hpa, 1),
                    "blh": round(float(blh) * scales["wind_scale"], 1)
                })

            return trends

        except Exception as e:
            print(f"Error fetching historical trends: {e}")
            return []

    def get_forecast(self, lat, lon):
        """Returns the weather forecast and downscales pollutant forecasts dynamically for each coordinates."""
        if self.ds_combined is None:
            return []

        try:
            import requests
            from datetime import datetime
            
            # Fetch weather from Open-Meteo (next 48 hours)
            weather_url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&hourly=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m&forecast_days=2&timezone=auto"
            weather_res = requests.get(weather_url).json()
            
            # Fetch AQI from Open-Meteo Air Quality (next 48 hours)
            aqi_url = f"https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat}&longitude={lon}&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone&forecast_days=2&timezone=auto"
            aqi_res = requests.get(aqi_url).json()
            
            w_hourly = weather_res.get("hourly", {})
            a_hourly = aqi_res.get("hourly", {})
            
            times = w_hourly.get("time", [])
            
            forecast_out = []
            
            for i, time_str in enumerate(times):
                if i >= 48:
                    break
                    
                # Weather variables
                temp_c = w_hourly.get("temperature_2m", [])[i]
                rh = w_hourly.get("relative_humidity_2m", [])[i]
                pressure_hpa = w_hourly.get("surface_pressure", [])[i]
                wind_speed = w_hourly.get("wind_speed_10m", [])[i]
                
                # Pollutants (ug/m3)
                pm10_ug = a_hourly.get("pm10", [])[i] if a_hourly.get("pm10") else 50.0
                pm25_ug = a_hourly.get("pm2_5", [])[i] if a_hourly.get("pm2_5") else 25.0
                co_ug = a_hourly.get("carbon_monoxide", [])[i] if a_hourly.get("carbon_monoxide") else 500.0
                no2_ug = a_hourly.get("nitrogen_dioxide", [])[i] if a_hourly.get("nitrogen_dioxide") else 20.0
                o3_ug = a_hourly.get("ozone", [])[i] if a_hourly.get("ozone") else 40.0
                
                # CPCB logic for CO (needs mg/m3)
                co_mg = co_ug / 1000.0 if co_ug is not None else 0.5
                
                # Estimate HCHO
                hcho_ppb = (no2_ug * 0.15 + 2.0) if no2_ug is not None else 5.0
                
                # Replace None with defaults if open-meteo fails for a specific hour
                temp_c = temp_c if temp_c is not None else 25.0
                rh = rh if rh is not None else 50.0
                pressure_hpa = pressure_hpa if pressure_hpa is not None else 1010.0
                wind_speed = wind_speed if wind_speed is not None else 10.0
                pm10_ug = pm10_ug if pm10_ug is not None else 50.0
                pm25_ug = pm25_ug if pm25_ug is not None else 25.0
                co_mg = co_mg if co_mg is not None else 0.5
                no2_ug = no2_ug if no2_ug is not None else 20.0
                o3_ug = o3_ug if o3_ug is not None else 40.0
                
                # Apply ML Bias Correction to PM2.5
                if self.ml_model and self.ml_model.model is not None:
                    try:
                        bias = self.ml_model.predict({
                            "temperature_2m": temp_c,
                            "wind_speed_10m (km/h)": wind_speed,
                            "relative_humidity_2m (%)": rh
                        })["prediction"]
                        pm25_ug = max(0.0, pm25_ug + bias)
                    except:
                        pass
                
                aqi = self.calculate_cpcb_aqi(no2_ug, o3_ug, pm25_ug, pm10_ug, co_mg)
                
                # Format time string for the frontend (just the hour for the chart)
                hour_str = datetime.fromisoformat(time_str).strftime("%H:00")
                
                forecast_out.append({
                    "hour_index": i,
                    "time": hour_str,
                    "timestamp": time_str + ":00Z",
                    "temperature": round(temp_c, 2),
                    "humidity": round(rh, 1),
                    "pressure": round(pressure_hpa, 1),
                    "wind_speed": round(wind_speed, 2),
                    "aqi": aqi,
                    "o3": round(o3_ug, 1),
                    "no2": round(no2_ug, 1),
                    "co": round(co_mg, 2),
                    "hcho": round(hcho_ppb, 1),
                    "pm25": round(pm25_ug, 1),
                    "pm10": round(pm10_ug, 1)
                })

            return forecast_out

        except Exception as e:
            print(f"Error generating forecast: {e}")
            return []
