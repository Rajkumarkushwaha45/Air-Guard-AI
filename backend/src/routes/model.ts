import { Router } from 'express';
import axios from 'axios';

const router = Router();
const ML_API_URL = process.env.ML_API_URL || 'http://127.0.0.1:8000';

router.post('/train', async (req, res) => {
  try {
    const response = await axios.post(`${ML_API_URL}/model/train`);
    res.json(response.data);
  } catch (error) {
    console.error('Error triggering model training:', error);
    res.status(500).json({ error: 'Failed to train model' });
  }
});

import { z } from 'zod';

const predictSchema = z.record(z.string(), z.number());

router.post('/predict', async (req, res) => {
  try {
    const body = predictSchema.parse(req.body);
    const response = await axios.post(`${ML_API_URL}/model/predict`, body);
    res.json(response.data);
  } catch (error) {
    console.error('Error predicting from model:', error);
    res.status(400).json({ error: 'Failed to get prediction, invalid input' });
  }
});

export default router;
