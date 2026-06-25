import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const AQICN_API_KEY = process.env.AQICN_API_KEY;

export const getAqiData = async (lat: string, lon: string) => {
  if (!AQICN_API_KEY) {
    throw new Error('AQICN_API_KEY is not configured');
  }

  try {
    const response = await axios.get(`https://api.waqi.info/feed/geo:${lat};${lon}/`, {
      params: {
        token: AQICN_API_KEY
      }
    });

    if (response.data.status !== 'ok') {
      throw new Error(response.data.data || 'AQICN API Error');
    }

    const iaqi = response.data.data.iaqi;

    return {
      aqi: response.data.data.aqi,
      o3: iaqi.o3 ? iaqi.o3.v : null,
      no2: iaqi.no2 ? iaqi.no2.v : null,
      pm25: iaqi.pm25 ? iaqi.pm25.v : null,
      pm10: iaqi.pm10 ? iaqi.pm10.v : null,
    };
  } catch (error) {
    console.error('AQICN API Error:', error);
    throw new Error('Failed to fetch AQI data');
  }
};
