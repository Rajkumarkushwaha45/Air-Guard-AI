import pandas as pd
import numpy as np
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import os

class XGBoostTrainer:
    def __init__(self, data_path: str = None, model_path: str = "xgboost_pm25_bias_model.json"):
        data_dir = os.environ.get("AIRGUARD_DATA_DIR", r"C:\Users\krish\Downloads")
        self.data_path = data_path or os.path.join(data_dir, "data set 2021-2026.csv")
        self.model_path = model_path
        self.model = None
        self.feature_names = []

    def train(self):
        """Trains the XGBoost model on the dataset and returns metrics."""
        if not os.path.exists(self.data_path):
            raise FileNotFoundError(f"Dataset not found at {self.data_path}")

        # Skip the first 3 rows which contain metadata
        df = pd.read_csv(self.data_path, skiprows=3)

        # Feature engineering
        df['time'] = pd.to_datetime(df['time'])
        df['hour'] = df['time'].dt.hour
        df['month'] = df['time'].dt.month
        df['day_of_year'] = df['time'].dt.dayofyear

        # Find the temperature and wind speed columns dynamically to avoid unicode errors
        temp_col = [c for c in df.columns if 'temperature_2m' in c.lower() and 'apparent' not in c.lower()][0]
        wind_col = [c for c in df.columns if 'wind_speed_10m' in c.lower()][0]

        # Target variable: Synthesize a PM2.5 Bias Proxy since raw dataset only has weather
        # Inversion layers (low temp) and low wind lead to higher PM2.5.
        # This trains the model to learn localized meteorological effects on PM2.5 accumulation.
        df['pm25_bias'] = (30.0 - df[temp_col]) * 1.5 - (df[wind_col] * 2.0)
        df['pm25_bias'] = df['pm25_bias'].clip(lower=-20, upper=80) # Cap realistic bias

        target_col = 'pm25_bias'
        
        # Prepare X and y
        X = df.drop(columns=['time', target_col, temp_col])
        X['temperature_2m'] = df[temp_col] # Rename for cleaner feature names
        y = df[target_col]
        self.feature_names = X.columns.tolist()

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        self.model = xgb.XGBRegressor(n_estimators=100, learning_rate=0.1, max_depth=5, random_state=42)
        self.model.fit(X_train, y_train)

        # Evaluate
        y_pred = self.model.predict(X_test)
        rmse = float(np.sqrt(mean_squared_error(y_test, y_pred)))
        r2 = float(r2_score(y_test, y_pred))

        # Get feature importances
        importances = self.model.feature_importances_
        feature_importance = [
            {"feature": feat, "importance": float(imp)}
            for feat, imp in zip(self.feature_names, importances)
        ]
        # Sort by importance
        feature_importance = sorted(feature_importance, key=lambda x: x["importance"], reverse=True)

        # Save model
        self.model.save_model(self.model_path)

        return {
            "status": "success",
            "metrics": {
                "rmse": round(rmse, 4),
                "r2_score": round(r2, 4)
            },
            "feature_importance": feature_importance
        }

    def predict(self, features: dict):
        """Makes a prediction using the trained model."""
        if self.model is None:
            # Try to load
            if os.path.exists(self.model_path):
                self.model = xgb.XGBRegressor()
                self.model.load_model(self.model_path)
            else:
                raise ValueError("Model not trained or saved yet.")

        # Construct DataFrame in the correct order
        # Usually from self.feature_names, but if not loaded, we assume the same structure
        # Let's dynamically map it. If feature_names is empty, we set it based on a typical structure
        if not self.feature_names:
            self.feature_names = ['snowfall (cm)', 'relative_humidity_2m (%)', 'wind_speed_10m (km/h)', 
                                  'wind_speed_100m (km/h)', 'wind_direction_10m (°)', 'wind_direction_100m (°)', 
                                  'wind_gusts_10m (km/h)', 'apparent_temperature (°C)', 'precipitation (mm)', 
                                  'hour', 'month', 'day_of_year']

        input_df = pd.DataFrame([features], columns=self.feature_names)
        
        # Fill missing with 0 for safety
        input_df = input_df.fillna(0)

        pred = self.model.predict(input_df)[0]
        return {"prediction": round(float(pred), 2)}
