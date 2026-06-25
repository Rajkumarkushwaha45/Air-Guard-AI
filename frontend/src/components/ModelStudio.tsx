import React, { useState } from 'react';
import axios from 'axios';
import { Activity, Brain, Server, CheckCircle, RefreshCw, BarChart } from 'lucide-react';

export const ModelStudio: React.FC = () => {
  const [training, setTraining] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [results, setResults] = useState<Record<string, any> | null>(null);
  const [error, setError] = useState('');

  const [features, setFeatures] = useState({
    'snowfall (cm)': 0,
    'relative_humidity_2m (%)': 50,
    'wind_speed_10m (km/h)': 10,
    'wind_speed_100m (km/h)': 15,
    'wind_direction_10m (°)': 180,
    'wind_direction_100m (°)': 180,
    'wind_gusts_10m (km/h)': 15,
    'apparent_temperature (°C)': 25,
    'precipitation (mm)': 0,
    'hour': 12,
    'month': 6,
    'day_of_year': 160
  });
  
  const [prediction, setPrediction] = useState<number | null>(null);

  const trainModel = async () => {
    setTraining(true);
    setError('');
    try {
      const res = await axios.post('http://localhost:5000/api/model/train');
      if (res.data.status === 'success') {
        setResults(res.data);
      } else {
        setError(res.data.message || 'Error training model');
      }
    } catch {
      setError('Failed to reach backend.');
    } finally {
      setTraining(false);
    }
  };

  const predict = async () => {
    try {
      const res = await axios.post('http://localhost:5000/api/model/predict', features);
      setPrediction(res.data.prediction);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Error making prediction');
      } else {
        setError('Error making prediction');
      }
    }
  };

  const handleInputChange = (key: string, value: string) => {
    setFeatures(prev => ({ ...prev, [key]: parseFloat(value) || 0 }));
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Brain size={120} />
        </div>
        
        <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-2">
          <Brain className="text-blue-400" /> Model Training Studio
        </h2>
        <p className="text-white/60 mb-8 max-w-2xl">
          Train a custom XGBoost model directly on your meteorological dataset. Achieve high accuracy and make real-time predictions right from the dashboard.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Training Panel */}
          <div className="bg-black/20 rounded-2xl p-6 border border-white/10 flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
                <Server className="text-purple-400" size={20} /> Training Engine
              </h3>
              <p className="text-white/70 mb-4 text-sm">
                Target Variable: <strong>temperature_2m (°C)</strong> <br />
                Model: <strong>XGBoost Regressor</strong> <br />
                Dataset: <strong>data set 2021-2026.csv</strong>
              </p>
            </div>
            
            {error && <div className="bg-red-500/20 text-red-200 p-3 rounded-lg text-sm mb-4">{error}</div>}

            <button 
              onClick={trainModel} 
              disabled={training}
              className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
                training ? 'bg-blue-500/50 cursor-not-allowed' : 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 hover:scale-[1.02]'
              }`}
            >
              {training ? <RefreshCw className="animate-spin" /> : <Activity />}
              {training ? 'Training Model (This may take a moment)...' : 'Train Custom Model'}
            </button>
          </div>

          {/* Results Panel */}
          <div className="bg-black/20 rounded-2xl p-6 border border-white/10">
            <h3 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
              <BarChart className="text-green-400" size={20} /> Accuracy Metrics
            </h3>
            
            {!results && !training && (
              <div className="h-full flex items-center justify-center text-white/40 italic pb-8">
                Model not trained yet.
              </div>
            )}
            {training && (
              <div className="h-full flex items-center justify-center text-blue-400 animate-pulse pb-8">
                Fitting trees...
              </div>
            )}
            
            {results && !training && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="text-white/50 text-xs mb-1">RMSE (Root Mean Squared Error)</div>
                    <div className="text-2xl font-bold text-white">{results.metrics.rmse} °C</div>
                  </div>
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="text-white/50 text-xs mb-1">R² Score (Accuracy)</div>
                    <div className="text-2xl font-bold text-green-400 flex items-center gap-2">
                      {(results.metrics.r2_score * 100).toFixed(2)}% <CheckCircle size={16} />
                    </div>
                  </div>
                </div>
                
                <div>
                  <div className="text-white/70 text-sm mb-2">Top Feature Importances</div>
                  <div className="space-y-2">
                    {results.feature_importance.slice(0, 3).map((f: {feature: string; importance: number}, idx: number) => (
                      <div key={idx} className="flex items-center justify-between text-sm bg-white/5 p-2 rounded-lg">
                        <span className="text-white/80">{f.feature.replace(' (%)','').replace(' (°C)','')}</span>
                        <span className="text-blue-400 font-mono">{(f.importance * 100).toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Prediction Sandbox */}
      <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 shadow-2xl">
        <h3 className="text-2xl font-bold text-white mb-6">Prediction Sandbox</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
          {Object.entries(features).map(([key, val]) => (
            <div key={key} className="bg-black/20 p-3 rounded-xl border border-white/5">
              <label className="block text-xs text-white/50 mb-1 truncate" title={key}>{key}</label>
              <input 
                type="number" 
                value={val}
                onChange={(e) => handleInputChange(key, e.target.value)}
                className="w-full bg-transparent text-white border-b border-white/20 focus:border-blue-400 outline-none font-mono"
              />
            </div>
          ))}
        </div>
        
        <div className="flex items-center gap-6 bg-gradient-to-r from-blue-900/40 to-purple-900/40 p-6 rounded-2xl border border-white/10">
          <button 
            onClick={predict}
            className="px-8 py-3 bg-white text-black font-bold rounded-xl hover:bg-white/90 transition-all shadow-[0_0_20px_rgba(255,255,255,0.3)] flex-shrink-0"
          >
            Predict Temperature
          </button>
          
          <div className="flex-grow flex items-center justify-end">
            <div className="text-right">
              <div className="text-white/50 text-sm">Predicted Value</div>
              <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300">
                {prediction !== null ? `${prediction} °C` : '-- °C'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
