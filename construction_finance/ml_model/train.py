import os
import django
import pandas as pd
import numpy as np
import joblib
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error

# Setup Django Environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'construction_finance.settings')
django.setup()

def generate_synthetic_data(num_samples=1000):
    np.random.seed(42)
    
    # Range of values
    areas = np.random.randint(500, 10000, size=num_samples)
    floors = np.random.randint(1, 20, size=num_samples)
    
    # 0: Rural, 1: Semi-Urban, 2: Urban
    locations = np.random.choice([0, 1, 2], size=num_samples)
    
    # 0: Low, 1: Standard, 2: Premium
    materials = np.random.choice([0, 1, 2], size=num_samples)
    
    # 0: Mixed, 1: RCC, 2: Steel
    structures = np.random.choice([0, 1, 2], size=num_samples)
    
    # Base cost calculation (Area * base rate)
    # Rate per sqft based on location and material
    base_rates = 1000 + (locations * 500) + (materials * 800) + (structures * 300)
    
    # Floor multiplier (higher floors cost more)
    floor_mult = 1.0 + (floors * 0.05)
    
    # Final cost estimation with some random noise (±5%)
    estimated_costs = (areas * base_rates * floor_mult) * np.random.uniform(0.95, 1.05, size=num_samples)
    
    # Duration estimation (months)
    # Base 3 months + roughly 1 month per 1000 sq ft + 0.5 months per floor
    estimated_duration = 3 + (areas / 1000) + (floors * 0.5)
    # Add noise
    estimated_duration = estimated_duration * np.random.uniform(0.9, 1.1, size=num_samples)
    estimated_duration = np.ceil(estimated_duration)
    
    data = pd.DataFrame({
        'area': areas,
        'floors': floors,
        'location': locations,
        'material_quality': materials,
        'structure_type': structures,
        'estimated_cost': estimated_costs,
        'estimated_duration_months': estimated_duration
    })
    
    return data

def train_and_save_model():
    print("Generating synthetic data...")
    df = generate_synthetic_data(2000)
    
    X = df[['area', 'floors', 'location', 'material_quality', 'structure_type']]
    y_cost = df['estimated_cost']
    y_duration = df['estimated_duration_months']
    
    X_train, X_test, yc_train, yc_test, yd_train, yd_test = train_test_split(
        X, y_cost, y_duration, test_size=0.2, random_state=42
    )
    
    print("Training Cost Regressor...")
    cost_model = RandomForestRegressor(n_estimators=100, random_state=42)
    cost_model.fit(X_train, yc_train)
    
    pred_c = cost_model.predict(X_test)
    print(f"Cost MAE: {mean_absolute_error(yc_test, pred_c):.2f}")
    
    print("Training Duration Regressor...")
    duration_model = RandomForestRegressor(n_estimators=100, random_state=42)
    duration_model.fit(X_train, yd_train)
    
    pred_d = duration_model.predict(X_test)
    print(f"Duration MAE: {mean_absolute_error(yd_test, pred_d):.2f}")
    
    # Save the models
    model_dir = os.path.dirname(os.path.abspath(__file__))
    joblib.dump(cost_model, os.path.join(model_dir, 'cost_model.pkl'))
    joblib.dump(duration_model, os.path.join(model_dir, 'duration_model.pkl'))
    print("Models saved successfully in ml_model directory.")

if __name__ == '__main__':
    train_and_save_model()
