<div align="center">

# 🌬️ AirGuard AI

### AI-Powered Air Quality Monitoring & Forecasting System

[![React](https://img.shields.io/badge/React-19.x-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![XGBoost](https://img.shields.io/badge/XGBoost-ML-FF6600?style=for-the-badge&logo=xgboost&logoColor=white)](https://xgboost.readthedocs.io/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)

**A real-time air quality intelligence dashboard that uses machine learning models trained on ERA5 reanalysis data to forecast pollutant concentrations (O₃, NO₂, CO, HCHO) across major Indian cities.**

</div>

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Running the Application](#-running-the-application)
- [Project Structure](#-project-structure)
- [API Endpoints](#-api-endpoints)
- [Screenshots](#-screenshots)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

- 🗺️ **Interactive Map** — Live Leaflet map with dark/light mode tile layers for 10+ Indian cities
- 📊 **Real-time Dashboard** — 8 metric cards displaying PM2.5, PM10, O₃, NO₂, CO, HCHO, Temperature & Wind Speed
- 🤖 **ML Forecasting** — XGBoost models trained on ECMWF ERA5 NetCDF reanalysis data for hourly pollutant predictions
- 📈 **12-Hour Forecast Charts** — Interactive Recharts-based time series visualizations
- 🛰️ **Satellite Data Panel** — Simulated Copernicus Sentinel-5P TROPOMI satellite coverage tracking
- 🔬 **Correlation Analytics** — Pearson correlation heatmaps & scatter plots for weather-pollutant relationships
- 🌓 **Dark/Light Theme** — Full glassmorphism UI with seamless theme transitions
- 📱 **Responsive Design** — Works across desktop, tablet, and mobile screens
- 🏥 **Health Advisories** — AI-generated health recommendations based on current air quality levels

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| React 19 + TypeScript | UI Framework |
| Vite 8 | Build Tool & Dev Server |
| TailwindCSS 4 | Styling |
| Recharts | Data Visualization |
| React-Leaflet | Interactive Maps |
| Framer Motion | Animations |
| TanStack React Query | Data Fetching & Caching |
| React Router v7 | Client-side Routing |

### Backend
| Technology | Purpose |
|---|---|
| Node.js + Express 5 | API Proxy Server |
| TypeScript | Type Safety |
| Zod | Request Validation |
| Axios | HTTP Client |
| Node-Cache | In-memory Caching |

### ML API
| Technology | Purpose |
|---|---|
| Python + FastAPI | ML Service |
| XGBoost | Gradient Boosting Models |
| Pandas + NumPy | Data Processing |
| xarray + netCDF4 | ERA5 Climate Data Parsing |
| scikit-learn | Model Training Utilities |
| SciPy | Statistical Analysis |

---

## 🏗️ Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│                 │     │                  │     │                 │
│   React Frontend│────▶│  Node.js Backend │────▶│  Python ML API  │
│   (Port 5173)   │     │   (Port 5000)    │     │   (Port 8000)   │
│                 │     │                  │     │                 │
│  • Dashboard    │     │  • API Proxy     │     │  • XGBoost      │
│  • Charts       │     │  • Validation    │     │  • ERA5 Data    │
│  • Maps         │     │  • Caching       │     │  • Forecasting  │
│                 │     │                  │     │                 │
└─────────────────┘     └──────────────────┘     └─────────────────┘
```

---

## 📌 Prerequisites

Make sure you have the following installed on your system:

- **Node.js** (v18 or higher) — [Download](https://nodejs.org/)
- **Python** (v3.10 or higher) — [Download](https://www.python.org/)
- **npm** (comes with Node.js)
- **pip** (comes with Python)

---

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/airguard-ai.git
cd airguard-ai
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 3. Install Backend Dependencies

```bash
cd ../backend
npm install
```

### 4. Install ML API Dependencies

```bash
cd ../ml_api
pip install -r requirements.txt
```

---

## ▶️ Running the Application

You need **3 separate terminals** to run all services simultaneously.

### Terminal 1 — Start the ML API (Python)
```bash
cd ml_api
uvicorn main:app --port 8000 --reload
```

### Terminal 2 — Start the Backend (Node.js)
```bash
cd backend
npm run dev
```

### Terminal 3 — Start the Frontend (React)
```bash
cd frontend
npm run dev
```

### 🌐 Open in Browser

Once all three services are running, open your browser and navigate to:

```
http://localhost:5173
```

---

## 📁 Project Structure

```
airguard-ai/
├── frontend/                   # React + Vite Frontend
│   ├── src/
│   │   ├── App.tsx             # Main application (Dashboard, routes, pages)
│   │   ├── components/
│   │   │   ├── AIForecastPanel.tsx
│   │   │   ├── ChartSection.tsx
│   │   │   ├── FloatingCard.tsx
│   │   │   ├── MapArea.tsx
│   │   │   ├── MetricCard.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── TopBar.tsx
│   │   ├── services/
│   │   │   └── api.ts          # API service layer
│   │   └── lib/
│   │       └── utils.ts
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                    # Node.js Express Backend
│   ├── src/
│   │   ├── index.ts            # Server entry point
│   │   └── routes/
│   │       ├── weather.ts      # Weather & AQI proxy routes
│   │       └── model.ts        # ML model prediction routes
│   └── package.json
│
├── ml_api/                     # Python FastAPI ML Service
│   ├── main.py                 # FastAPI app entry point
│   ├── era5_service.py         # ERA5 NetCDF data processing
│   ├── model_trainer.py        # XGBoost model training
│   ├── requirements.txt
│   ├── xgboost_temperature_model.json
│   └── xgboost_pm25_bias_model.json
│
├── .gitignore
└── README.md
```

---

## 🔌 API Endpoints

### Backend Proxy (Port 5000)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/weather/live?lat={lat}&lon={lon}` | Get live weather & AQI data for a location |
| `GET` | `/api/weather/forecast?lat={lat}&lon={lon}` | Get 12-hour pollutant forecast |
| `GET` | `/api/weather/historical?lat={lat}&lon={lon}` | Get 30-day historical weather trends |
| `GET` | `/api/weather/correlation?lat={lat}&lon={lon}` | Get weather-pollutant correlation matrix |
| `POST` | `/api/model/predict` | Submit features for ML model prediction |

### ML API (Port 8000)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/weather?lat={lat}&lon={lon}` | Fetch weather data from ERA5 datasets |
| `GET` | `/forecast?lat={lat}&lon={lon}` | Generate hourly pollutant forecasts |
| `GET` | `/historical?lat={lat}&lon={lon}` | Retrieve historical climate data |
| `GET` | `/correlation?lat={lat}&lon={lon}` | Compute Pearson correlations |

---

## 🖼️ Screenshots

> Add your screenshots here after running the application:
>
> ```
> ![Dashboard](screenshots/dashboard.png)
> ![Forecast](screenshots/forecast.png)
> ![Analytics](screenshots/analytics.png)
> ```

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the ISC License.

---

<div align="center">

**Made with ❤️ for cleaner air**

</div>
