from fastapi import FastAPI
from pydantic import BaseModel
from typing import List, Dict, Any
from era5_service import ERA5Service
from model_trainer import XGBoostTrainer

app = FastAPI(title="AirGuard ML API")

# Initialize the services
era5_service = ERA5Service()
trainer = XGBoostTrainer()

@app.on_event("startup")
def startup_event():
    era5_service.load_data()

class PredictionRequest(BaseModel):
    lat: float
    lon: float

class ForecastPoint(BaseModel):
    time: str
    value: float

@app.get("/")
def read_root():
    return {
        "message": "AirGuard ML API is running",
        "netcdf_loaded": era5_service.ds_combined is not None,
        "csv_loaded": era5_service.df_pollutant is not None
    }

@app.get("/met/current")
def get_current_met(lat: float, lon: float):
    """Retrieve current weather observation from NetCDF files."""
    return era5_service.get_current_weather(lat, lon)

@app.get("/met/forecast")
def get_met_forecast(lat: float, lon: float):
    """Retrieve 48-hour weather forecast cycle."""
    return era5_service.get_forecast(lat, lon)

@app.get("/met/historical")
def get_historical_met(lat: float, lon: float):
    """Retrieve daily average weather trend over the last month (Dec 2024)."""
    return era5_service.get_historical_trends(lat, lon)

@app.get("/met/correlation")
def get_met_correlation():
    """Retrieve Pearson correlation matrix and scatter data points."""
    return {
        "matrix": era5_service.correlation_matrix,
        "scatter": era5_service.scatter_points
    }

@app.post("/predict/no2", response_model=List[ForecastPoint])
def predict_no2(request: PredictionRequest):
    """Retrieve weather-downscaled hourly forecast for NO2."""
    forecast = era5_service.get_forecast(request.lat, request.lon)
    return [
        ForecastPoint(time=f"+{f['hour_index']}h", value=f['no2'])
        for f in forecast
    ]

@app.post("/predict/o3", response_model=List[ForecastPoint])
def predict_o3(request: PredictionRequest):
    """Retrieve weather-downscaled hourly forecast for O3."""
    forecast = era5_service.get_forecast(request.lat, request.lon)
    return [
        ForecastPoint(time=f"+{f['hour_index']}h", value=f['o3'])
        for f in forecast
    ]

@app.post("/predict/co", response_model=List[ForecastPoint])
def predict_co(request: PredictionRequest):
    """Retrieve weather-downscaled hourly forecast for CO."""
    forecast = era5_service.get_forecast(request.lat, request.lon)
    return [
        ForecastPoint(time=f"+{f['hour_index']}h", value=f['co'])
        for f in forecast
    ]

@app.post("/predict/hcho", response_model=List[ForecastPoint])
def predict_hcho(request: PredictionRequest):
    """Retrieve weather-downscaled hourly forecast for HCHO."""
    forecast = era5_service.get_forecast(request.lat, request.lon)
    return [
        ForecastPoint(time=f"+{f['hour_index']}h", value=f['hcho'])
        for f in forecast
    ]

@app.post("/model/train")
def train_model():
    """Triggers the XGBoost model training on the dataset."""
    try:
        result = trainer.train()
        return result
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.post("/model/predict")
def predict_model(features: Dict[str, Any]):
    """Uses the trained XGBoost model to predict PM2.5 bias."""
    try:
        result = trainer.predict(features)
        return result
    except Exception as e:
        return {"status": "error", "message": str(e)}
