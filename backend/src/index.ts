import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import weatherRoutes from './routes/weather';
import modelRoutes from './routes/model';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
app.use(express.json());

// Routes
app.use('/api/weather', weatherRoutes);
app.use('/api/model', modelRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'AirGuard AI Backend is running' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
