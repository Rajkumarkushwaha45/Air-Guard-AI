import pandas as pd
import numpy as np
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import joblib

# File path
file_path = r"c:\Users\krish\Downloads\data set 2021-2026.csv"

print("Loading dataset...")
# Skip the first 3 rows which contain metadata
df = pd.read_csv(file_path, skiprows=3)

# Display columns
print(f"Columns: {df.columns.tolist()}")

# Drop 'time' column for the features, but maybe extract hour/month first
df['time'] = pd.to_datetime(df['time'])
df['hour'] = df['time'].dt.hour
df['month'] = df['time'].dt.month
df['day_of_year'] = df['time'].dt.dayofyear

# Target variable: let's assume we want to predict 'temperature_2m (°C)'
target_col = 'temperature_2m (°C)'

# Drop 'time' and target variable from features
X = df.drop(columns=['time', target_col])
y = df[target_col]

print(f"Dataset shape: {X.shape}")

print("Splitting dataset...")
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

print("Training XGBoost Regressor model...")
model = xgb.XGBRegressor(n_estimators=100, learning_rate=0.1, max_depth=5, random_state=42)
model.fit(X_train, y_train)

print("Evaluating model...")
y_pred = model.predict(X_test)
mse = mean_squared_error(y_test, y_pred)
rmse = np.sqrt(mse)
r2 = r2_score(y_test, y_pred)

print(f"RMSE: {rmse:.4f}")
print(f"R2 Score: {r2:.4f}")

# Feature importance
importances = model.feature_importances_
feature_names = X.columns
importance_df = pd.DataFrame({'Feature': feature_names, 'Importance': importances}).sort_values(by='Importance', ascending=False)
print("\nFeature Importances:")
print(importance_df)

model_path = r"c:\Users\krish\Downloads\New folder\xgboost_temperature_model.json"
model.save_model(model_path)
print(f"\nModel saved to {model_path}")
