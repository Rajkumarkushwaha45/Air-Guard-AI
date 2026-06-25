import axios from 'axios';

const BACKEND_URL = '/api';

export interface WeatherData {
  temperature: number;
  humidity: number;
  pressure: number;
  wind_speed: number;
  blh?: number;
}

export interface AqiData {
  aqi: number;
  o3: number | null;
  no2: number | null;
  co?: number | null;
  hcho?: number | null;
  pm25: number | null;
  pm10: number | null;
}

export interface LiveDataResponse {
  timestamp: string;
  location: { lat: string; lon: string };
  data_source?: string;
  weather: WeatherData;
  aqi: AqiData;
}

export interface ForecastPointResponse {
  time: string;
  hour_index: number;
  o3: number;
  no2: number;
  co: number;
  hcho: number;
  pm25: number;
  pm10: number;
  temperature: number;
  wind_speed: number;
  humidity: number;
  pressure: number;
  blh: number;
}

export interface HistoricalWeatherPoint {
  date: string;
  temperature: number;
  wind_speed: number;
  humidity: number;
  pressure: number;
  blh: number;
}

export interface CorrelationMatrixResponse {
  matrix: Record<string, Record<string, number>>;
  scatter: {
    temp: number;
    wind: number;
    no2: number;
    o3: number;
    rh: number;
    pressure: number;
  }[];
}

export const fetchLiveData = async (lat: number, lon: number): Promise<LiveDataResponse> => {
  try {
    const response = await axios.get(`${BACKEND_URL}/weather/live`, { params: { lat, lon } });
    return response.data;
  } catch (error) {
    console.error("Failed to fetch live data", error);
    throw new Error("Failed to fetch live data", { cause: error });
  }
};

export const fetchWeatherForecast = async (lat: number, lon: number): Promise<ForecastPointResponse[]> => {
  try {
    const response = await axios.get(`${BACKEND_URL}/weather/forecast`, { params: { lat, lon } });
    return response.data;
  } catch (error) {
    console.error("Failed to fetch forecast", error);
    throw new Error("Failed to fetch weather forecast", { cause: error });
  }
};

export const fetchHistoricalWeather = async (lat: number, lon: number): Promise<HistoricalWeatherPoint[]> => {
  try {
    const response = await axios.get(`${BACKEND_URL}/weather/historical`, { params: { lat, lon } });
    return response.data;
  } catch (error) {
    console.error("Failed to fetch historical", error);
    throw new Error("Failed to fetch historical weather", { cause: error });
  }
};

export const fetchWeatherPollutantCorrelation = async (): Promise<CorrelationMatrixResponse> => {
  try {
    const response = await axios.get(`${BACKEND_URL}/weather/correlation`);
    return response.data;
  } catch (error) {
    console.error("Failed to fetch correlation matrix", error);
    throw new Error("Failed to fetch weather-pollutant correlations", { cause: error });
  }
};
