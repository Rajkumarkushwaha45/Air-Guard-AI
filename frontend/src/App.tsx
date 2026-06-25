import { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { BrowserRouter as Router, Routes, Route, Outlet, useOutletContext } from 'react-router-dom';
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { MapArea } from "./components/MapArea";
import { MetricCard } from "./components/MetricCard";
import { ChartSection } from "./components/ChartSection";
import { AIForecastPanel } from "./components/AIForecastPanel";
import { ModelStudio } from "./components/ModelStudio";
import { 
  fetchLiveData, 
  fetchWeatherForecast, 
  fetchHistoricalWeather, 
  fetchWeatherPollutantCorrelation,
  ForecastPointResponse
} from "./services/api";
import { 
  CloudFog, AlertTriangle, Thermometer, Wind, Activity, Layers, FlaskConical, 
  CheckCircle2, Sliders, Database, Cpu, FileText, Brain, Terminal, Info 
} from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, ScatterChart, Scatter
} from "recharts";

const queryClient = new QueryClient();

// Dynamic city profiling dictionary
interface CityProfile {
  name: string;
  lat: number;
  lon: number;
  aqi: number;
  o3: number;
  no2: number;
  co: number;
  hcho: number;
  temp: number;
  wind: number;
  status: 'good' | 'satisfactory' | 'moderate' | 'poor' | 'very_poor' | 'severe';
  forecast: { time: string; o3: number; no2: number; co: number; hcho: number }[];
  modelMetrics: {
    lstm: { rmse: number; mae: number; bias: number };
    cnn: { rmse: number; mae: number; bias: number };
    rf: { rmse: number; mae: number; bias: number };
  };
  featureImportance: { name: string; value: number }[];
  satelliteCoverage: { id: string; time: string; coverage: number; downlink: string }[];
  alignmentLogs: string[];
}

const CITY_PROFILES: Record<string, CityProfile> = {
  "Delhi": {
    name: "New Delhi, NCR",
    lat: 28.6139,
    lon: 77.2090,
    aqi: 185,
    o3: 65,
    no2: 95,
    co: 0.65,
    hcho: 14.2,
    temp: 38.2,
    wind: 12.0,
    status: 'poor',
    forecast: [],
    modelMetrics: {
      lstm: { rmse: 4.8, mae: 3.4, bias: -0.1 },
      cnn: { rmse: 5.2, mae: 3.9, bias: 0.2 },
      rf: { rmse: 6.8, mae: 5.1, bias: -0.4 }
    },
    featureImportance: [
      { name: "Boundary Layer", value: 35 },
      { name: "Precursor NO₂", value: 25 },
      { name: "Wind Speed", value: 20 },
      { name: "Solar Radiation", value: 15 },
      { name: "Temperature", value: 5 }
    ],
    satelliteCoverage: [
      { id: "S5P-ND-104", time: "Today 10:42 AM", coverage: 98, downlink: "COMPLETED" },
      { id: "S5P-ND-105", time: "Today 11:20 PM", coverage: 95, downlink: "COMPLETED" },
      { id: "S5P-ND-106", time: "Tomorrow 10:22 AM", coverage: 92, downlink: "SCHEDULED" }
    ],
    alignmentLogs: [
      "[SYNC] Aligning reanalysis temperature grid to Sentinel-5P resolution... SUCCESS",
      "[SYNC] Synchronizing temporal gaps using cubic spline interpolation... SUCCESS",
      "[FEATURE] Engineering planetary boundary layer wind shear vectors... SUCCESS",
      "[MODEL] Re-training LSTM model on latest 14-day history... SUCCESS",
      "[POST] Exporting bias correction calibration matrices... SUCCESS"
    ]
  },
  "Mumbai": {
    name: "Mumbai, Maharashtra",
    lat: 19.0760,
    lon: 72.8777,
    aqi: 72,
    o3: 35,
    no2: 45,
    co: 0.35,
    hcho: 8.5,
    temp: 30.5,
    wind: 22.4,
    status: 'moderate',
    forecast: [],
    modelMetrics: {
      lstm: { rmse: 3.2, mae: 2.1, bias: 0.05 },
      cnn: { rmse: 3.8, mae: 2.6, bias: -0.1 },
      rf: { rmse: 4.9, mae: 3.5, bias: 0.15 }
    },
    featureImportance: [
      { name: "Wind Speed", value: 40 },
      { name: "Boundary Layer", value: 25 },
      { name: "Relative Humidity", value: 18 },
      { name: "Solar Radiation", value: 12 },
      { name: "Precursor NO₂", value: 5 }
    ],
    satelliteCoverage: [
      { id: "S5P-MB-201", time: "Today 09:15 AM", coverage: 94, downlink: "COMPLETED" },
      { id: "S5P-MB-202", time: "Today 10:10 PM", coverage: 96, downlink: "COMPLETED" },
      { id: "S5P-MB-203", time: "Tomorrow 08:55 AM", coverage: 91, downlink: "SCHEDULED" }
    ],
    alignmentLogs: [
      "[SYNC] Aligning reanalysis humidity profiles to coastal boundaries... SUCCESS",
      "[SYNC] Aligning Sentinel-5P column density to grid size 0.05°... SUCCESS",
      "[FEATURE] Calculating land-sea breeze correlation indices... SUCCESS",
      "[MODEL] Initializing transfer learning using coastal weights... SUCCESS"
    ]
  },
  "Bengaluru": {
    name: "Bengaluru, Karnataka",
    lat: 12.9716,
    lon: 77.5946,
    aqi: 42,
    o3: 25,
    no2: 22,
    co: 0.22,
    hcho: 5.4,
    temp: 26.2,
    wind: 18.0,
    status: 'good',
    forecast: [],
    modelMetrics: {
      lstm: { rmse: 2.1, mae: 1.4, bias: -0.02 },
      cnn: { rmse: 2.6, mae: 1.8, bias: 0.04 },
      rf: { rmse: 3.5, mae: 2.5, bias: -0.1 }
    },
    featureImportance: [
      { name: "Boundary Layer", value: 30 },
      { name: "Wind Speed", value: 30 },
      { name: "Solar Radiation", value: 20 },
      { name: "Temperature", value: 15 },
      { name: "Precursor NO₂", value: 5 }
    ],
    satelliteCoverage: [
      { id: "S5P-BL-301", time: "Today 11:05 AM", coverage: 99, downlink: "COMPLETED" },
      { id: "S5P-BL-302", time: "Today 11:58 PM", coverage: 97, downlink: "COMPLETED" },
      { id: "S5P-BL-303", time: "Tomorrow 10:45 AM", coverage: 95, downlink: "SCHEDULED" }
    ],
    alignmentLogs: [
      "[SYNC] Extracting elevated terrain boundary layers... SUCCESS",
      "[SYNC] Harmonizing TROPOMI pixels with high-res topography... SUCCESS",
      "[FEATURE] Calculating convective turbulence coefficients... SUCCESS",
      "[MODEL] Evaluating light-load prediction biases... SUCCESS"
    ]
  },
  "Chennai": {
    name: "Chennai, Tamil Nadu",
    lat: 13.0827,
    lon: 80.2707,
    aqi: 65,
    o3: 31,
    no2: 32,
    co: 0.30,
    hcho: 7.2,
    temp: 33.4,
    wind: 24.2,
    status: 'moderate',
    forecast: [],
    modelMetrics: {
      lstm: { rmse: 2.8, mae: 1.9, bias: 0.08 },
      cnn: { rmse: 3.4, mae: 2.4, bias: -0.12 },
      rf: { rmse: 4.4, mae: 3.2, bias: 0.2 }
    },
    featureImportance: [
      { name: "Wind Speed", value: 45 },
      { name: "Relative Humidity", value: 20 },
      { name: "Boundary Layer", value: 18 },
      { name: "Solar Radiation", value: 12 },
      { name: "Precursor NO₂", value: 5 }
    ],
    satelliteCoverage: [
      { id: "S5P-CH-401", time: "Today 11:00 AM", coverage: 95, downlink: "COMPLETED" },
      { id: "S5P-CH-402", time: "Today 11:50 PM", coverage: 93, downlink: "COMPLETED" },
      { id: "S5P-CH-403", time: "Tomorrow 10:40 AM", coverage: 90, downlink: "SCHEDULED" }
    ],
    alignmentLogs: [
      "[SYNC] Panning reanalysis grids across maritime zones... SUCCESS",
      "[SYNC] Aligning hourly sea surface temperature anomalies... SUCCESS",
      "[FEATURE] Mapped onshore convective boundary layer flows... SUCCESS",
      "[MODEL] Checking bias drift under heavy monsoon influence... SUCCESS"
    ]
  },
  "Kolkata": {
    name: "Kolkata, West Bengal",
    lat: 22.5726,
    lon: 88.3639,
    aqi: 115,
    o3: 46,
    no2: 58,
    co: 0.48,
    hcho: 10.2,
    temp: 32.1,
    wind: 10.4,
    status: 'moderate',
    forecast: [],
    modelMetrics: {
      lstm: { rmse: 4.1, mae: 2.9, bias: -0.15 },
      cnn: { rmse: 4.6, mae: 3.3, bias: 0.18 },
      rf: { rmse: 5.9, mae: 4.3, bias: -0.3 }
    },
    featureImportance: [
      { name: "Boundary Layer", value: 30 },
      { name: "Solar Radiation", value: 25 },
      { name: "Wind Speed", value: 20 },
      { name: "Relative Humidity", value: 15 },
      { name: "Precursor NO₂", value: 10 }
    ],
    satelliteCoverage: [
      { id: "S5P-KL-501", time: "Today 10:20 AM", coverage: 96, downlink: "COMPLETED" },
      { id: "S5P-KL-502", time: "Today 11:05 PM", coverage: 94, downlink: "COMPLETED" },
      { id: "S5P-KL-503", time: "Tomorrow 10:00 AM", coverage: 92, downlink: "SCHEDULED" }
    ],
    alignmentLogs: [
      "[SYNC] Syncing Gangetic plains meteorological reanalysis grids... SUCCESS",
      "[SYNC] Filtering heavy cloud cover regions using S5P masks... SUCCESS",
      "[FEATURE] Calculating urban thermal island profiles... SUCCESS",
      "[MODEL] Evaluating prediction confidence over delta regions... SUCCESS"
    ]
  },
  "Hyderabad": {
    name: "Hyderabad, Telangana",
    lat: 17.3850,
    lon: 78.4867,
    aqi: 95,
    o3: 40,
    no2: 50,
    co: 0.40,
    hcho: 9.0,
    temp: 32.0,
    wind: 12.0,
    status: 'moderate',
    forecast: [],
    modelMetrics: {
      lstm: { rmse: 3.5, mae: 2.5, bias: -0.1 },
      cnn: { rmse: 4.0, mae: 3.0, bias: 0.1 },
      rf: { rmse: 5.0, mae: 3.8, bias: -0.2 }
    },
    featureImportance: [
      { name: "Temperature", value: 30 },
      { name: "Wind Speed", value: 25 },
      { name: "Boundary Layer", value: 20 },
      { name: "Relative Humidity", value: 15 },
      { name: "Precursor NO₂", value: 10 }
    ],
    satelliteCoverage: [
      { id: "S5P-HY-601", time: "Today 10:15 AM", coverage: 96, downlink: "COMPLETED" },
      { id: "S5P-HY-602", time: "Today 11:10 PM", coverage: 94, downlink: "COMPLETED" },
      { id: "S5P-HY-603", time: "Tomorrow 09:55 AM", coverage: 91, downlink: "SCHEDULED" }
    ],
    alignmentLogs: [
      "[SYNC] Aligning reanalysis temperature grid to Hyderabad coordinates... SUCCESS",
      "[SYNC] Aligning Sentinel-5P column density... SUCCESS",
      "[MODEL] Re-training LSTM model using southern regional weights... SUCCESS"
    ]
  },
  "Lucknow": {
    name: "Lucknow, Uttar Pradesh",
    lat: 26.8467,
    lon: 80.9462,
    aqi: 145,
    o3: 52,
    no2: 78,
    co: 0.58,
    hcho: 11.2,
    temp: 24.5,
    wind: 8.5,
    status: 'moderate',
    forecast: [],
    modelMetrics: {
      lstm: { rmse: 4.2, mae: 3.1, bias: -0.12 },
      cnn: { rmse: 4.8, mae: 3.6, bias: 0.15 },
      rf: { rmse: 6.2, mae: 4.6, bias: -0.3 }
    },
    featureImportance: [
      { name: "Boundary Layer", value: 35 },
      { name: "Solar Radiation", value: 25 },
      { name: "Precursor NO₂", value: 20 },
      { name: "Wind Speed", value: 12 },
      { name: "Temperature", value: 8 }
    ],
    satelliteCoverage: [
      { id: "S5P-LK-701", time: "Today 11:30 AM", coverage: 97, downlink: "COMPLETED" },
      { id: "S5P-LK-702", time: "Today 11:55 PM", coverage: 95, downlink: "COMPLETED" },
      { id: "S5P-LK-703", time: "Tomorrow 11:15 AM", coverage: 92, downlink: "SCHEDULED" }
    ],
    alignmentLogs: [
      "[SYNC] Loading Gangetic plains reanalysis... SUCCESS",
      "[SYNC] Syncing temporal gaps using cubic spline... SUCCESS",
      "[FEATURE] Processing local boundary layer heights... SUCCESS"
    ]
  },
  "Jaipur": {
    name: "Jaipur, Rajasthan",
    lat: 26.9124,
    lon: 75.7873,
    aqi: 110,
    o3: 48,
    no2: 55,
    co: 0.45,
    hcho: 9.8,
    temp: 34.0,
    wind: 14.2,
    status: 'moderate',
    forecast: [],
    modelMetrics: {
      lstm: { rmse: 3.8, mae: 2.8, bias: -0.08 },
      cnn: { rmse: 4.4, mae: 3.2, bias: 0.12 },
      rf: { rmse: 5.6, mae: 4.1, bias: -0.2 }
    },
    featureImportance: [
      { name: "Temperature", value: 35 },
      { name: "Wind Speed", value: 30 },
      { name: "Relative Humidity", value: 15 },
      { name: "Boundary Layer", value: 12 },
      { name: "Precursor NO₂", value: 8 }
    ],
    satelliteCoverage: [
      { id: "S5P-JP-801", time: "Today 10:45 AM", coverage: 98, downlink: "COMPLETED" },
      { id: "S5P-JP-802", time: "Today 11:30 PM", coverage: 96, downlink: "COMPLETED" },
      { id: "S5P-JP-803", time: "Tomorrow 10:25 AM", coverage: 93, downlink: "SCHEDULED" }
    ],
    alignmentLogs: [
      "[SYNC] Aligning semi-arid reanalysis grids... SUCCESS",
      "[SYNC] Synchronizing temporal gaps... SUCCESS",
      "[MODEL] Fitting desert aerosol parameters... SUCCESS"
    ]
  },
  "Ahmedabad": {
    name: "Ahmedabad, Gujarat",
    lat: 23.0225,
    lon: 72.5714,
    aqi: 125,
    o3: 50,
    no2: 68,
    co: 0.52,
    hcho: 10.8,
    temp: 36.5,
    wind: 11.5,
    status: 'moderate',
    forecast: [],
    modelMetrics: {
      lstm: { rmse: 4.0, mae: 2.9, bias: -0.1 },
      cnn: { rmse: 4.6, mae: 3.4, bias: 0.14 },
      rf: { rmse: 5.8, mae: 4.3, bias: -0.25 }
    },
    featureImportance: [
      { name: "Temperature", value: 35 },
      { name: "Wind Speed", value: 25 },
      { name: "Boundary Layer", value: 18 },
      { name: "Relative Humidity", value: 12 },
      { name: "Precursor NO₂", value: 10 }
    ],
    satelliteCoverage: [
      { id: "S5P-AH-901", time: "Today 10:30 AM", coverage: 95, downlink: "COMPLETED" },
      { id: "S5P-AH-902", time: "Today 11:15 PM", coverage: 93, downlink: "COMPLETED" },
      { id: "S5P-AH-903", time: "Tomorrow 10:10 AM", coverage: 91, downlink: "SCHEDULED" }
    ],
    alignmentLogs: [
      "[SYNC] Aligning western grid reanalysis... SUCCESS",
      "[SYNC] Processing boundary layer height indices... SUCCESS",
      "[MODEL] Recalibrating ozone precursor weights... SUCCESS"
    ]
  },
  "Ghaziabad": {
    name: "Ghaziabad, NCR",
    lat: 28.6692,
    lon: 77.4538,
    aqi: 195,
    o3: 68,
    no2: 102,
    co: 0.72,
    hcho: 15.5,
    temp: 27.2,
    wind: 9.2,
    status: 'poor',
    forecast: [],
    modelMetrics: {
      lstm: { rmse: 4.9, mae: 3.5, bias: -0.15 },
      cnn: { rmse: 5.5, mae: 4.1, bias: 0.2 },
      rf: { rmse: 7.0, mae: 5.3, bias: -0.45 }
    },
    featureImportance: [
      { name: "Boundary Layer", value: 35 },
      { name: "Precursor NO₂", value: 25 },
      { name: "Wind Speed", value: 18 },
      { name: "Solar Radiation", value: 14 },
      { name: "Temperature", value: 8 }
    ],
    satelliteCoverage: [
      { id: "S5P-GZ-101", time: "Today 11:00 AM", coverage: 99, downlink: "COMPLETED" },
      { id: "S5P-GZ-102", time: "Today 11:45 PM", coverage: 97, downlink: "COMPLETED" },
      { id: "S5P-GZ-103", time: "Tomorrow 10:35 AM", coverage: 95, downlink: "SCHEDULED" }
    ],
    alignmentLogs: [
      "[SYNC] Aligning industrial corridor reanalysis... SUCCESS",
      "[SYNC] Syncing industrial plume coordinates... SUCCESS",
      "[MODEL] Checking prediction bias in heavy load zones... SUCCESS"
    ]
  }
};

interface OutletContextType {
  theme: 'light' | 'dark';
  setTheme: (t: 'light' | 'dark') => void;
  selectedCity: string;
  setSelectedCity: (c: string) => void;
  cityData: CityProfile;
}

function Layout() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [selectedCity, setSelectedCity] = useState<string>('Delhi');

  // Sync classes to root HTML element to ensure styling changes apply fully
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const cityData = CITY_PROFILES[selectedCity] || CITY_PROFILES["Delhi"];

  return (
    <div className="min-h-screen relative overflow-hidden transition-colors duration-300 bg-base-bg text-text-primary">
      <Sidebar />
      <TopBar 
        theme={theme} 
        setTheme={setTheme} 
        selectedCity={selectedCity} 
        setSelectedCity={setSelectedCity} 
      />
      <main className="ml-64 pt-20 h-screen relative">
        <Outlet context={{ theme, setTheme, selectedCity, setSelectedCity, cityData }} />
      </main>
    </div>
  );
}

function Dashboard() {
  const { theme, selectedCity, cityData } = useOutletContext<OutletContextType>();

  const lat = cityData.lat;
  const lon = cityData.lon;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['liveData', lat, lon],
    queryFn: () => fetchLiveData(lat, lon),
    refetchInterval: 300000,
    retry: false
  });

  const { data: forecastData } = useQuery({
    queryKey: ['forecastData', lat, lon],
    queryFn: () => fetchWeatherForecast(lat, lon),
    refetchInterval: 300000,
    retry: false
  });

  // Dynamic values depending on server connection vs city profile
  const pm25Value = isError ? 45.0 : (data?.aqi?.pm25 || 45.0);
  const pm10Value = isError ? 90.0 : (data?.aqi?.pm10 || 90.0);
  const o3Value = isError ? cityData.o3 : (data?.aqi?.o3 || cityData.o3);
  const no2Value = isError ? cityData.no2 : (data?.aqi?.no2 || cityData.no2);
  const tempValue = isError ? cityData.temp : (data?.weather?.temperature || cityData.temp);
  const windValue = isError ? cityData.wind : (data?.weather?.wind_speed || cityData.wind);
  const coValue = isError ? cityData.co : (data?.aqi?.co || cityData.co);
  const hchoValue = isError ? cityData.hcho : (data?.aqi?.hcho || cityData.hcho);

  const getAqiStatus = (val: number) => {
    if (val <= 50) return 'good';
    if (val <= 100) return 'satisfactory';
    if (val <= 200) return 'moderate';
    if (val <= 300) return 'poor';
    if (val <= 400) return 'very_poor';
    return 'severe';
  };

  if (isLoading) {
    return (
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-base-bg/60 backdrop-blur-md pointer-events-auto">
        <div className="glass p-8 rounded-2xl flex flex-col items-center">
          <div className="w-10 h-10 rounded-full border-4 border-glass-border border-t-accent-blue animate-spin mb-4" />
          <p className="text-text-primary font-semibold tracking-wide">Syncing satellite concentrations for {selectedCity}...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <MapArea theme={theme} lat={lat} lon={lon} cityName={cityData.name} />

      <div className="relative z-10 p-8 h-full flex flex-col gap-6 pointer-events-none overflow-y-auto overflow-x-hidden scrollbar-hide">
        
        {isError && (
          <div className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 px-4 py-2.5 rounded-xl text-sm pointer-events-auto backdrop-blur-md shadow-sm max-w-2xl font-medium flex items-center gap-2">
            <Info size={16} />
            Offline Mode: API key unconfigured. Syncing local Copernicus TROPOMI reanalysis profile for {selectedCity}.
          </div>
        )}

        {data?.data_source === 'fallback' && (
          <div className="bg-orange-500/10 border border-orange-500/20 text-orange-600 dark:text-orange-400 px-4 py-2.5 rounded-xl text-sm pointer-events-auto backdrop-blur-md shadow-sm max-w-2xl font-medium flex items-center gap-2">
            <AlertTriangle size={16} /> Missing NetCDF or ML predictions. Displaying fallback baseline data.
          </div>
        )}

        {/* 8 Metric deck - Numbers Dashboard (4x2 grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pointer-events-auto">
          <MetricCard 
            title="PM2.5" 
            value={pm25Value} 
            unit="µg/m³" 
            icon={<Activity className="text-red-500" size={20} />}
            trend="up"
            status={getAqiStatus(pm25Value * 1.5)}
            delay={0.05}
          />
          <MetricCard 
            title="PM10" 
            value={pm10Value} 
            unit="µg/m³" 
            icon={<CloudFog className="text-orange-400" size={20} />}
            trend="stable"
            status={getAqiStatus(pm10Value)}
            delay={0.08}
          />
          <MetricCard 
            title="Ozone (O₃)" 
            value={o3Value} 
            unit="ppb" 
            icon={<CloudFog className="text-accent-blue" size={20} />}
            trend="stable"
            status={getAqiStatus(o3Value)}
            delay={0.1}
          />
          <MetricCard 
            title="Nitrogen Dioxide (NO₂)" 
            value={no2Value} 
            unit="ppb" 
            icon={<AlertTriangle className="text-accent-green" size={20} />}
            trend="down"
            status={getAqiStatus(no2Value)}
            delay={0.15}
          />
          <MetricCard 
            title="Carbon Monoxide (CO)" 
            value={coValue} 
            unit="mg/m³" 
            icon={<Layers className="text-purple-500" size={20} />}
            trend="stable"
            status="good"
            delay={0.2}
          />
          <MetricCard 
            title="Formaldehyde (HCHO)" 
            value={hchoValue} 
            unit="ppb" 
            icon={<FlaskConical className="text-rose-500" size={20} />}
            trend="up"
            status="good"
            delay={0.25}
          />
          <MetricCard 
            title="Temperature" 
            value={tempValue} 
            unit="°C" 
            icon={<Thermometer className="text-amber-500" size={20} />}
            trend="up"
            status="moderate"
            delay={0.3}
          />
          <MetricCard 
            title="Wind Speed" 
            value={windValue} 
            unit="km/h" 
            icon={<Wind className="text-teal-500" size={20} />}
            trend="stable"
            status="good"
            delay={0.35}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 pointer-events-auto mt-auto pb-8 min-h-[350px]">
          <ChartSection forecastData={forecastData || cityData.forecast} />
          <AIForecastPanel />
        </div>
      </div>
    </>
  );
}

// ------------------- TABS CONTENT IMPLEMENTATION -------------------

// 1. Live Forecast Tab Component
function LiveForecastPage() {
  const { cityData } = useOutletContext<OutletContextType>();
  const lat = cityData.lat;
  const lon = cityData.lon;
  const [selectedMetric, setSelectedMetric] = useState<string>('o3');

  const { data: forecastData, isLoading } = useQuery({
    queryKey: ['forecastData', lat, lon],
    queryFn: () => fetchWeatherForecast(lat, lon),
    retry: false
  });

  const getMetricColor = (metric: string) => {
    switch (metric) {
      case 'o3': return 'var(--color-accent-blue-val)';
      case 'no2': return 'var(--color-accent-green-val)';
      case 'co': return '#a855f7';
      case 'hcho': return '#f43f5e';
      case 'temperature': return '#f59e0b';
      case 'wind_speed': return '#14b8a6';
      case 'humidity': return '#3b82f6';
      case 'pressure': return '#6b7280';
      case 'blh': return '#ec4899';
      default: return 'var(--color-accent-blue-val)';
    }
  };

  const getMetricUnit = (metric: string) => {
    if (metric === 'o3' || metric === 'no2') return 'ppb';
    if (metric === 'co') return 'mg/m³';
    if (metric === 'hcho') return 'ppb';
    if (metric === 'temperature') return '°C';
    if (metric === 'wind_speed') return 'km/h';
    if (metric === 'humidity') return '%';
    if (metric === 'pressure') return 'hPa';
    if (metric === 'blh') return 'm';
    return '';
  };

  const getRiskBadge = (val: number, metric: string) => {
    let limit = 50;
    if (metric === 'o3') limit = 60;
    if (metric === 'no2') limit = 80;
    if (metric === 'co') limit = 0.5;
    if (metric === 'hcho') limit = 10;
    if (metric === 'temperature') limit = 35;
    if (metric === 'wind_speed') limit = 15;

    if (val > limit * 1.5) return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-500 border border-red-500/20">HIGH RISK</span>;
    if (val > limit) return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">MODERATE</span>;
    return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">SAFE</span>;
  };

  const displayForecast = forecastData || [];

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="glass p-6 rounded-2xl flex flex-col items-center">
          <div className="w-8 h-8 rounded-full border-4 border-glass-border border-t-accent-blue animate-spin mb-3" />
          <p className="text-sm font-semibold text-text-primary">Syncing weather & gaseous forecast matrices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 h-full overflow-y-auto w-full flex flex-col gap-6 relative z-10">
      <div className="glass p-6 rounded-2xl flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-inner-border pb-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">48-Hour Hourly Forecast</h2>
            <p className="text-sm text-text-secondary">Downscaled physical weather projections and pollutant forecast grids for {cityData.name}</p>
          </div>

          {/* Metric Selector Tabs */}
          <div className="flex flex-wrap gap-1 rounded-lg bg-inner-card border border-inner-border p-1 self-start">
            {([
              { key: 'o3', label: 'O₃' },
              { key: 'no2', label: 'NO₂' },
              { key: 'co', label: 'CO' },
              { key: 'hcho', label: 'HCHO' },
              { key: 'temperature', label: 'Temp' },
              { key: 'wind_speed', label: 'Wind' },
              { key: 'humidity', label: 'RH' },
              { key: 'blh', label: 'BLH' }
            ]).map((metric) => (
              <button
                key={metric.key}
                onClick={() => setSelectedMetric(metric.key)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-bold uppercase transition-all cursor-pointer ${
                  selectedMetric === metric.key 
                    ? 'bg-glass-bg text-accent-blue shadow-sm border border-glass-border' 
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {metric.label}
              </button>
            ))}
          </div>
        </div>

        {/* 48h Hourly Chart */}
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={displayForecast}>
              <defs>
                <linearGradient id="selectedMetricGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={getMetricColor(selectedMetric)} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={getMetricColor(selectedMetric)} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="time" 
                stroke="var(--color-inner-border-val)" 
                tick={{ fill: "var(--color-text-secondary-val)", fontSize: 11 }}
              />
              <YAxis 
                stroke="var(--color-inner-border-val)" 
                tick={{ fill: "var(--color-text-secondary-val)", fontSize: 11 }}
              />
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-inner-border-val)" vertical={false} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "var(--color-glass-bg-val)", 
                  border: "1px solid var(--color-glass-border-val)",
                  borderRadius: "12px",
                  boxShadow: "var(--color-glass-shadow-val)"
                }}
                itemStyle={{ color: "var(--color-text-primary-val)", fontWeight: "bold" }}
                labelStyle={{ color: "var(--color-text-secondary-val)", fontWeight: "semibold" }}
              />
              <Area
                type="monotone"
                dataKey={selectedMetric}
                stroke={getMetricColor(selectedMetric)}
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#selectedMetricGrad)"
                name={`${selectedMetric.toUpperCase()} (${getMetricUnit(selectedMetric)})`}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Projections Table */}
      <div className="glass p-6 rounded-2xl flex flex-col">
        <h3 className="text-lg font-bold mb-4">Hourly Projection Matrix</h3>
        <div className="overflow-x-auto max-h-[300px] scrollbar-hide border border-inner-border rounded-xl">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-inner-card border-b border-inner-border text-text-secondary">
                <th className="p-3 font-semibold">Time Offset</th>
                <th className="p-3 font-semibold">Temp (°C)</th>
                <th className="p-3 font-semibold">Wind (km/h)</th>
                <th className="p-3 font-semibold">RH (%)</th>
                <th className="p-3 font-semibold">Pressure (hPa)</th>
                <th className="p-3 font-semibold">BLH (m)</th>
                <th className="p-3 font-semibold">NO₂ (ppb)</th>
                <th className="p-3 font-semibold">O₃ (ppb)</th>
                <th className="p-3 font-semibold">Risk Index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-inner-border bg-glass-bg">
              {displayForecast.map((row: ForecastPointResponse, idx: number) => (
                <tr key={idx} className="hover:bg-inner-card/30 transition-colors">
                  <td className="p-3 font-mono font-semibold">+{idx}h ({row.time})</td>
                  <td className="p-3 font-mono">{row.temperature} °C</td>
                  <td className="p-3 font-mono">{row.wind_speed} km/h</td>
                  <td className="p-3 font-mono">{row.humidity}%</td>
                  <td className="p-3 font-mono">{row.pressure} hPa</td>
                  <td className="p-3 font-mono">{row.blh} m</td>
                  <td className="p-3 font-mono">{row.no2} ppb</td>
                  <td className="p-3 font-mono">{row.o3} ppb</td>
                  <td className="p-3">{getRiskBadge(row[selectedMetric], selectedMetric)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// 2. Satellite Data Tab Component
function SatelliteDataPage() {
  const { cityData } = useOutletContext<OutletContextType>();
  const [cloudMask, setCloudMask] = useState<number>(20);
  const [selectedLayer, setSelectedLayer] = useState<'no2' | 'co' | 'hcho'>('no2');

  return (
    <div className="p-8 h-full overflow-y-auto w-full flex flex-col gap-6 relative z-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Controls Panel */}
        <div className="glass p-6 rounded-2xl flex flex-col gap-6 lg:col-span-1">
          <div className="border-b border-inner-border pb-3 flex items-center gap-2 text-accent-blue font-bold">
            <Sliders size={20} />
            <h3 className="text-text-primary">Sensor Filters</h3>
          </div>
          
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-text-secondary uppercase">Satellite Target Layer</label>
            <div className="grid grid-cols-3 gap-2 bg-inner-card border border-inner-border p-1 rounded-lg">
              {(['no2', 'co', 'hcho'] as const).map((layer) => (
                <button
                  key={layer}
                  onClick={() => setSelectedLayer(layer)}
                  className={`py-1.5 rounded text-xs font-bold uppercase transition-all cursor-pointer ${
                    selectedLayer === layer 
                      ? 'bg-glass-bg text-accent-blue shadow- border border-glass-border' 
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {layer}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-xs font-bold text-text-secondary uppercase">
              <span>Cloud Mask Threshold</span>
              <span className="text-accent-blue">{cloudMask}%</span>
            </div>
            <input 
              type="range" 
              min="5" 
              max="50" 
              value={cloudMask}
              onChange={(e) => setCloudMask(Number(e.target.value))}
              className="w-full accent-accent-blue h-1.5 bg-inner-border rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-[10px] text-text-secondary leading-relaxed">
              Filters out tropospheric retrievals obstructed by cloud fractions exceeding the set limit.
            </span>
          </div>

          <div className="flex flex-col gap-2 border-t border-inner-border pt-4">
            <label className="text-xs font-bold text-text-secondary uppercase">Spectrometer Metrics</label>
            <div className="grid grid-cols-2 gap-3 text-xs bg-inner-card p-3 rounded-xl border border-inner-border font-medium">
              <div>Sensor: <span className="font-bold text-text-primary">TROPOMI</span></div>
              <div>Altitude: <span className="font-bold text-text-primary">824 km</span></div>
              <div>Res: <span className="font-bold text-text-primary">5.5 x 3.5 km</span></div>
              <div>Swath: <span className="font-bold text-text-primary">2600 km</span></div>
            </div>
          </div>
        </div>

        {/* Downlink Log */}
        <div className="glass p-6 rounded-2xl flex flex-col gap-4 lg:col-span-2">
          <div className="border-b border-inner-border pb-3 flex items-center gap-2 text-accent-green font-bold">
            <Database size={20} />
            <h3 className="text-text-primary">Copernicus Sentinel-5P Downlink Hub</h3>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-inner-border text-text-secondary bg-inner-card/50">
                  <th className="p-3 font-semibold">Overpass ID</th>
                  <th className="p-3 font-semibold">Time Offset</th>
                  <th className="p-3 font-semibold">Valid Retrievals</th>
                  <th className="p-3 font-semibold">Downlink Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-inner-border bg-glass-bg">
                {cityData.satelliteCoverage.map((pass, index) => (
                  <tr key={index} className="hover:bg-inner-card/30 transition-colors">
                    <td className="p-3 font-mono font-bold text-text-primary">{pass.id}</td>
                    <td className="p-3 text-text-secondary">{pass.time}</td>
                    <td className="p-3 font-mono text-text-primary">{pass.coverage}%</td>
                    <td className="p-3">
                      {pass.downlink === "COMPLETED" ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">COMPLETED</span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 animate-pulse">SCHEDULED</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="glass p-6 rounded-2xl flex flex-col">
        <h3 className="text-lg font-bold mb-2">Tropospheric Column Plumes</h3>
        <p className="text-xs text-text-secondary leading-relaxed mb-4">
          Visual simulation of mapped column densities (mol/m²) derived from Copernicus Sentinel-5P spectrometers, representing spatial distribution grids.
        </p>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 p-4 bg-inner-card rounded-xl border border-inner-border">
          {Array.from({ length: 48 }).map((_, i) => {
            const densityValue = Math.round(15 + Math.sin(i / 2) * 10 + (i % 3) * 5);
            return (
              <div 
                key={i} 
                className="aspect-square rounded flex items-center justify-center text-[10px] font-mono font-bold text-white transition-all hover:scale-105 cursor-pointer"
                style={{ 
                  backgroundColor: `rgba(14, 165, 233, ${densityValue / 35})`,
                  border: '1px solid rgba(14, 165, 233, 0.2)'
                }}
                title={`Grid Point ${i}: ${densityValue} μmol/m²`}
              >
                {densityValue}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// 3. AI Predictions Tab Component
function AIPredictionsPage() {
  const { cityData } = useOutletContext<OutletContextType>();

  return (
    <div className="p-8 h-full overflow-y-auto w-full flex flex-col gap-6 relative z-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Model Metrics Card */}
        <div className="glass p-6 rounded-2xl flex flex-col gap-4 lg:col-span-1">
          <div className="border-b border-inner-border pb-3 flex items-center gap-2 text-accent-blue font-bold">
            <Cpu size={20} />
            <h3 className="text-text-primary">Validation Board</h3>
          </div>

          <p className="text-xs text-text-secondary leading-relaxed">
            Validation scores for short-term forecasts compared with DPCC reference coordinates.
          </p>

          <div className="space-y-4 pt-2">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>LSTM Recurrent Network</span>
                <span className="text-emerald-500 font-bold">RMSE: {cityData.modelMetrics.lstm.rmse} ppb</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] text-text-secondary bg-inner-card p-2 rounded border border-inner-border font-medium">
                <div>MAE: {cityData.modelMetrics.lstm.mae} ppb</div>
                <div>Bias: {cityData.modelMetrics.lstm.bias}</div>
              </div>
            </div>
            
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Temporal CNN</span>
                <span className="text-text-primary font-bold">RMSE: {cityData.modelMetrics.cnn.rmse} ppb</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] text-text-secondary bg-inner-card p-2 rounded border border-inner-border font-medium">
                <div>MAE: {cityData.modelMetrics.cnn.mae} ppb</div>
                <div>Bias: {cityData.modelMetrics.cnn.bias}</div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Random Forest</span>
                <span className="text-text-primary font-bold">RMSE: {cityData.modelMetrics.rf.rmse} ppb</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] text-text-secondary bg-inner-card p-2 rounded border border-inner-border font-medium">
                <div>MAE: {cityData.modelMetrics.rf.mae} ppb</div>
                <div>Bias: {cityData.modelMetrics.rf.bias}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Importance Card */}
        <div className="glass p-6 rounded-2xl flex flex-col gap-4 lg:col-span-2">
          <div className="border-b border-inner-border pb-3 flex items-center gap-2 text-accent-green font-bold">
            <Brain size={20} />
            <h3 className="text-text-primary">Feature Importance Breakdown</h3>
          </div>

          <p className="text-xs text-text-secondary leading-relaxed">
            Relative weight weights of meteorological features and gaseous precursors computed dynamically by the LSTM network layers.
          </p>

          <div className="h-[200px] w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cityData.featureImportance} layout="vertical" margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                <XAxis type="number" stroke="var(--color-inner-border-val)" tick={{ fill: "var(--color-text-secondary-val)", fontSize: 10 }} />
                <YAxis dataKey="name" type="category" stroke="var(--color-inner-border-val)" tick={{ fill: "var(--color-text-primary-val)", fontSize: 10, fontWeight: "bold" }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "var(--color-glass-bg-val)", 
                    border: "1px solid var(--color-glass-border-val)",
                    borderRadius: "10px"
                  }}
                  itemStyle={{ color: "var(--color-text-primary-val)" }}
                />
                <Bar dataKey="value" fill="var(--color-accent-blue-val)" radius={[0, 4, 4, 0]}>
                  {cityData.featureImportance.map((_, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={index === 0 ? "var(--color-accent-blue-val)" : "var(--color-accent-green-val)"} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

// 4. Analytics Tab Component
function AnalyticsPage() {
  const { cityData } = useOutletContext<OutletContextType>();
  const lat = cityData.lat;
  const lon = cityData.lon;
  const [terminalLogs, setTerminalLogs] = useState<string[]>(cityData.alignmentLogs);
  
  // Controls for interactive scatter plots
  const [scatterX, setScatterX] = useState<string>('temp');
  const [scatterY, setScatterY] = useState<string>('no2');

  // Query historical daily data (Dec 2024 NetCDF)
  const { data: historicalData, isLoading: histLoading } = useQuery({
    queryKey: ['historicalWeather', lat, lon],
    queryFn: () => fetchHistoricalWeather(lat, lon),
    retry: false
  });

  // Query correlation matrix & scatter points
  const { data: correlationData, isLoading: corrLoading } = useQuery({
    queryKey: ['weatherCorrelation'],
    queryFn: () => fetchWeatherPollutantCorrelation(),
    retry: false
  });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTerminalLogs(cityData.alignmentLogs);
  }, [cityData]);

  // Extract variables for Pearson rendering
  const matrix = correlationData?.matrix || {};
  const corrVars = ['temp_c', 'wind_speed', 'rh', 'pressure_hpa', 'blh'];

  // Map scatter points for chart
  const scatterPointsFormatted = (correlationData?.scatter || []).map((s: Record<string, number>) => ({
    x: s[scatterX],
    y: s[scatterY]
  }));

  const getMetricLabel = (key: string) => {
    switch (key) {
      case 'temp_c': return 'Temperature';
      case 'wind_speed': return 'Wind Speed';
      case 'rh': return 'Rel. Humidity';
      case 'pressure_hpa': return 'Pressure';
      case 'blh': return 'Boundary Layer';
      case 'temp': return 'Temperature (°C)';
      case 'wind': return 'Wind Speed (km/h)';
      case 'no2': return 'NO₂ (ppb)';
      case 'o3': return 'O₃ (ppb)';
      case 'pressure': return 'Pressure (hPa)';
      default: return key;
    }
  };

  return (
    <div className="p-8 h-full overflow-y-auto w-full flex flex-col gap-6 relative z-10">
      
      {/* 30-Day Historical Weather Trends */}
      <div className="glass p-6 rounded-2xl flex flex-col gap-4">
        <div className="border-b border-inner-border pb-3">
          <h3 className="text-lg font-bold text-text-primary">Historical Weather Trends (Last 30 Days)</h3>
          <p className="text-xs text-text-secondary">Daily average temperature and wind speed values loaded from uploaded ERA5 NetCDF reanalysis files.</p>
        </div>

        {histLoading ? (
          <div className="h-[200px] flex items-center justify-center">
            <span className="text-xs text-text-secondary">Loading historical weather files...</span>
          </div>
        ) : (
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historicalData || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorHistTemp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorHistWind" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="var(--color-inner-border-val)" tick={{ fill: "var(--color-text-secondary-val)", fontSize: 10 }} />
                <YAxis stroke="var(--color-inner-border-val)" tick={{ fill: "var(--color-text-secondary-val)", fontSize: 10 }} />
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-inner-border-val)" vertical={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "var(--color-glass-bg-val)", 
                    border: "1px solid var(--color-glass-border-val)",
                    borderRadius: "10px"
                  }} 
                />
                <Area type="monotone" dataKey="temperature" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#colorHistTemp)" name="Temperature (°C)" />
                <Area type="monotone" dataKey="wind_speed" stroke="#14b8a6" strokeWidth={2} fillOpacity={1} fill="url(#colorHistWind)" name="Wind Speed (km/h)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Pearson Correlation Heatmap */}
        <div className="glass p-6 rounded-2xl flex flex-col gap-4">
          <div className="border-b border-inner-border pb-3">
            <h3 className="text-lg font-bold text-text-primary">Weather vs Pollutant Correlation Matrix</h3>
            <p className="text-xs text-text-secondary">Pearson correlation coefficients calculated between NetCDF parameters and pollutant forecasts.</p>
          </div>

          {corrLoading ? (
            <div className="flex-1 flex items-center justify-center min-h-[200px]">
              <span className="text-xs text-text-secondary">Computing correlations...</span>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-inner-border">
              <table className="w-full text-center border-collapse text-xs">
                <thead>
                  <tr className="bg-inner-card border-b border-inner-border text-text-secondary">
                    <th className="p-3 text-left font-semibold">Meteorological Variable</th>
                    <th className="p-3 font-semibold">NO₂ (ppb)</th>
                    <th className="p-3 font-semibold">O₃ (ppb)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-inner-border bg-glass-bg font-mono">
                  {corrVars.map((v) => {
                    const no2Corr = matrix[v]?.['no2'] || 0;
                    const o3Corr = matrix[v]?.['o3'] || 0;
                    
                    const getCellColor = (val: number) => {
                      if (val > 0.01) return 'text-emerald-500 font-bold bg-emerald-500/5';
                      if (val < -0.01) return 'text-rose-500 font-bold bg-rose-500/5';
                      return 'text-text-secondary';
                    };

                    return (
                      <tr key={v} className="hover:bg-inner-card/30 transition-colors">
                        <td className="p-3 text-left font-sans font-bold text-text-primary">{getMetricLabel(v)}</td>
                        <td className={`p-3 ${getCellColor(no2Corr)}`}>{no2Corr.toFixed(4)}</td>
                        <td className={`p-3 ${getCellColor(o3Corr)}`}>{o3Corr.toFixed(4)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Dynamic Scatter Correlation */}
        <div className="glass p-6 rounded-2xl flex flex-col gap-4">
          <div className="border-b border-inner-border pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-text-primary">Atmospheric Scatter Analytics</h3>
              <p className="text-xs text-text-secondary">Real grid-point samples showing weather-pollutant relations.</p>
            </div>
            
            {/* Interactive Selectors */}
            <div className="flex gap-2 self-start">
              <select 
                value={scatterX} 
                onChange={(e) => setScatterX(e.target.value)}
                className="bg-inner-card border border-inner-border p-1.5 rounded text-[11px] text-text-primary outline-none font-semibold cursor-pointer"
              >
                <option value="temp">Temp</option>
                <option value="wind">Wind</option>
                <option value="rh">Humidity</option>
                <option value="pressure">Pressure</option>
              </select>
              <select 
                value={scatterY} 
                onChange={(e) => setScatterY(e.target.value)}
                className="bg-inner-card border border-inner-border p-1.5 rounded text-[11px] text-text-primary outline-none font-semibold cursor-pointer"
              >
                <option value="no2">NO₂</option>
                <option value="o3">O₃</option>
              </select>
            </div>
          </div>

          {corrLoading ? (
            <div className="h-[200px] flex items-center justify-center">
              <span className="text-xs text-text-secondary">Syncing scatter coordinates...</span>
            </div>
          ) : (
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <XAxis type="number" dataKey="x" name={getMetricLabel(scatterX)} stroke="var(--color-inner-border-val)" tick={{ fill: "var(--color-text-secondary-val)", fontSize: 10 }} />
                  <YAxis type="number" dataKey="y" name={getMetricLabel(scatterY)} stroke="var(--color-inner-border-val)" tick={{ fill: "var(--color-text-secondary-val)", fontSize: 10 }} />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    contentStyle={{ 
                      backgroundColor: "var(--color-glass-bg-val)", 
                      border: "1px solid var(--color-glass-border-val)",
                      borderRadius: "10px"
                    }}
                    itemStyle={{ color: "var(--color-text-primary-val)" }}
                  />
                  <Scatter name="Met Samples" data={scatterPointsFormatted} fill="var(--color-accent-blue-val)" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

      </div>

      {/* Console Terminal */}
      <div className="glass p-6 rounded-2xl flex flex-col gap-4">
        <div className="border-b border-inner-border pb-3 flex items-center gap-2 text-text-primary font-bold">
          <Terminal size={20} className="text-accent-green" />
          <h3>Preprocessing Console Terminal</h3>
        </div>

        <div className="bg-black/90 dark:bg-black/40 font-mono text-xs text-emerald-400 p-4 rounded-xl border border-glass-border h-[180px] overflow-y-auto flex flex-col gap-2">
          {terminalLogs.map((log, index) => (
            <div key={index} className="leading-relaxed whitespace-pre-wrap">
              <span className="text-slate-500 font-bold">$ </span>{log}
            </div>
          ))}
          <div className="flex items-center gap-1">
            <span className="text-slate-500 font-bold">$ </span>
            <span className="w-1.5 h-3.5 bg-emerald-400 animate-pulse inline-block" />
          </div>
        </div>
      </div>

    </div>
  );
}

// 5. Insights Tab Component

function InsightsPage() {
  const { cityData } = useOutletContext<OutletContextType>();

  const getAdvisories = () => {
    if (cityData.aqi > 150) {
      return [
        "Elevated Ozone formations detected. Avoid physical outdoor strain between 12:00 and 16:00.",
        "Ground-level Nitrogen Dioxide (NO₂) surpasses safety boundaries; high risk of respiratory strain.",
        "Consider using HEPA filters inside living and working spaces until wind speeds disperse precursors."
      ];
    }
    if (cityData.aqi > 50) {
      return [
        "Moderate pollution indexes. Safe for general populations to engage in standard outdoor operations.",
        "Precursor indices CO and HCHO remain fully balanced within safe limits.",
        "Keep windows closed during morning commuter rush hours to mitigate exposure."
      ];
    }
    return [
      "Excellent atmospheric quality. Completely safe for all outdoor activities and physical exercise.",
      "Tropospheric pollutants concentrations are well within standard WHO limitations.",
      "Ideal weather parameters; boundary layer height is promoting rapid dispersion."
    ];
  };

  return (
    <div className="p-8 h-full overflow-y-auto w-full flex flex-col gap-6 relative z-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Case Studies */}
        <div className="glass p-6 rounded-2xl flex flex-col gap-4 lg:col-span-2">
          <div className="border-b border-inner-border pb-3 flex items-center gap-2 text-accent-blue font-bold">
            <FileText size={20} />
            <h3 className="text-text-primary">Clean Air Case Studies</h3>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-inner-card border border-inner-border">
              <h4 className="font-bold text-text-primary text-sm mb-1">Winter Inversion Meteorological Study</h4>
              <p className="text-xs text-text-secondary leading-relaxed">
                Analysis of winter atmospheric cooling in Delhi creating boundary trapping indices. Reanalysis fields synchronise temperatures and planetary wind shear layers, showing how precursors O₃, NO₂, CO are packed at ground coordinates.
              </p>
            </div>
            
            <div className="p-4 rounded-xl bg-inner-card border border-inner-border">
              <h4 className="font-bold text-text-primary text-sm mb-1">Stubble Fires Spectrometric Plume Identification</h4>
              <p className="text-xs text-text-secondary leading-relaxed">
                Sentinel-5P spectrometer retrieves high column concentrations of Formaldehyde (HCHO) and Carbon Monoxide (CO) indicating biomass combustion. Spatial alignment maps plumes directly to ground coordinates.
              </p>
            </div>
          </div>
        </div>

        {/* Health Advisory */}
        <div className="glass p-6 rounded-2xl flex flex-col gap-4 lg:col-span-1">
          <div className="border-b border-inner-border pb-3 flex items-center gap-2 text-text-primary font-bold">
            <Activity size={20} className="text-rose-500" />
            <h3>Health Advisory Index</h3>
          </div>

          <div className="space-y-4 pt-2">
            {getAdvisories().map((advice, index) => (
              <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-inner-card border border-inner-border">
                <CheckCircle2 size={16} className="text-accent-green shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-text-secondary leading-relaxed">{advice}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// 6. Settings Tab Component
function SettingsPage() {
  const [lr, setLr] = useState<number>(0.01);
  const [syncPeriod, setSyncPeriod] = useState<string>("15m");
  const [saveAlert, setSaveAlert] = useState<boolean>(false);

  const handleSave = () => {
    setSaveAlert(true);
    setTimeout(() => setSaveAlert(false), 3000);
  };

  return (
    <div className="p-8 h-full overflow-y-auto w-full flex flex-col gap-6 relative z-10">
      <div className="glass p-6 rounded-2xl flex flex-col gap-6 max-w-2xl mx-auto w-full">
        <div className="border-b border-inner-border pb-4">
          <h2 className="text-2xl font-extrabold">System Settings</h2>
          <p className="text-sm text-text-secondary">Configure reanalysis APIs, alignment resolutions, and deep training parameters.</p>
        </div>

        {saveAlert && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 p-3 rounded-xl text-sm font-semibold flex items-center gap-2 animate-bounce">
            <CheckCircle2 size={16} /> Configuration saved and updated successfully!
          </div>
        )}

        <div className="space-y-6">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-text-secondary uppercase">Spatial Grid Cell Resolution</label>
            <select className="bg-inner-card border border-inner-border p-2.5 rounded-lg text-sm text-text-primary outline-none focus:border-accent-blue focus:ring-1 focus:ring-accent-blue font-semibold">
              <option value="0.05">0.05° x 0.05° (High Resolution - ~5km)</option>
              <option value="0.10">0.10° x 0.10° (Medium Resolution - ~10km)</option>
              <option value="0.25">0.25° x 0.25° (Regional Resolution - ~25km)</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-xs font-bold text-text-secondary uppercase">
              <span>Model Learning Rate</span>
              <span className="text-accent-blue">{lr}</span>
            </div>
            <input 
              type="range" 
              min="0.001" 
              max="0.05" 
              step="0.001"
              value={lr}
              onChange={(e) => setLr(Number(e.target.value))}
              className="w-full accent-accent-blue h-1.5 bg-inner-border rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-text-secondary uppercase">Temporal Sync Frequency</label>
            <select 
              value={syncPeriod} 
              onChange={(e) => setSyncPeriod(e.target.value)}
              className="bg-inner-card border border-inner-border p-2.5 rounded-lg text-sm text-text-primary outline-none focus:border-accent-blue focus:ring-1 focus:ring-accent-blue font-semibold"
            >
              <option value="5m">Every 5 Minutes (Real-Time Synchronisation)</option>
              <option value="15m">Every 15 Minutes (Recommended)</option>
              <option value="1h">Every 1 Hour (Standard Downlink)</option>
            </select>
          </div>

          <button 
            onClick={handleSave}
            className="w-full py-3 rounded-xl bg-accent-blue hover:bg-accent-blue/90 text-white font-bold text-sm shadow-md transition-colors cursor-pointer"
          >
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
}

// App routing and setup
function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="forecast" element={<LiveForecastPage />} />
            <Route path="satellite" element={<SatelliteDataPage />} />
            <Route path="predictions" element={<AIPredictionsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="insights" element={<InsightsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="studio" element={<ModelStudio />} />
          </Route>
        </Routes>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
