import express from 'express';
import axios from 'axios';
import NodeCache from 'node-cache';

const router = express.Router();
const PYTHON_API_URL = process.env.ML_API_URL || 'http://127.0.0.1:8000';
const cache = new NodeCache({ stdTTL: 600 }); // 10 minutes cache

router.get('/live', async (req, res) => {
  try {
    const lat = req.query.lat as string;
    const lon = req.query.lon as string;

    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and Longitude are required' });
    }

    const cacheKey = `live_${lat}_${lon}`;
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    let weather = null;
    let aqi = null;
    let data_source = 'live';

    try {
      const pyWeatherRes = await axios.get(`${PYTHON_API_URL}/met/current`, {
        params: { lat, lon }
      });
      weather = pyWeatherRes.data;
    } catch (e) {
      console.error('Failed to load NetCDF weather from Python service:', e);
      data_source = 'fallback';
      weather = {
        temperature: 25.0,
        humidity: 60,
        pressure: 1010,
        wind_speed: 10.0,
        blh: 350
      };
    }

    try {
      const pyForecastRes = await axios.get(`${PYTHON_API_URL}/met/forecast`, {
        params: { lat, lon }
      });
      const firstPoint = pyForecastRes.data[0];
      aqi = {
        aqi: firstPoint.aqi,
        o3: firstPoint.o3,
        no2: firstPoint.no2,
        co: firstPoint.co,
        hcho: firstPoint.hcho,
        pm25: firstPoint.pm25,
        pm10: firstPoint.pm10
      };
    } catch (e) {
      console.error('Failed to get real AQI from Python service:', e);
      data_source = 'fallback';
      aqi = {
        aqi: 150,
        o3: 60,
        no2: 80,
        pm25: 75,
        pm10: 110
      };
    }

    const result = {
      timestamp: new Date().toISOString(),
      location: { lat, lon },
      data_source,
      weather,
      aqi
    };
    cache.set(cacheKey, result);
    res.json(result);
  } catch (error) {
    console.error('Error fetching live data:', error);
    res.status(500).json({ error: 'Failed to fetch live data' });
  }
});

// Proxy route for 48h forecasts
router.get('/forecast', async (req, res) => {
  try {
    const lat = req.query.lat as string;
    const lon = req.query.lon as string;

    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and Longitude are required' });
    }

    const cacheKey = `forecast_${lat}_${lon}`;
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    const response = await axios.get(`${PYTHON_API_URL}/met/forecast`, {
      params: { lat, lon }
    });
    
    cache.set(cacheKey, response.data);
    res.json(response.data);
  } catch (error: any) {
    console.error('Error proxying forecast:', error.message);
    res.status(500).json({ error: 'Failed to fetch weather forecast' });
  }
});

// Proxy route for historical trends
router.get('/historical', async (req, res) => {
  try {
    const lat = req.query.lat as string;
    const lon = req.query.lon as string;

    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and Longitude are required' });
    }

    const response = await axios.get(`${PYTHON_API_URL}/met/historical`, {
      params: { lat, lon }
    });
    res.json(response.data);
  } catch (error: any) {
    console.error('Error proxying historical:', error.message);
    res.status(500).json({ error: 'Failed to fetch historical weather' });
  }
});

// Proxy route for correlation analytics
router.get('/correlation', async (req, res) => {
  try {
    const response = await axios.get(`${PYTHON_API_URL}/met/correlation`);
    res.json(response.data);
  } catch (error: any) {
    console.error('Error proxying correlations:', error.message);
    res.status(500).json({ error: 'Failed to fetch weather-pollutant correlations' });
  }
});

export default router;
