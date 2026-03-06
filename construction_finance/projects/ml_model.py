import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
import joblib
import os

def train_baseline_model():
    # Synthetic dataset mimicking some basic rules
    # categorical: location, build_type, soil_type, finish_type
    # numerical: area, floors, add_ons_count
    
    data = {
        'area': [1000, 2000, 1500, 3000, 1200, 2500, 1800, 3500],
        'location': ['Kochi', 'Bangalore', 'Trivandrum', 'Bangalore', 'Kochi', 'Trivandrum', 'Bangalore', 'Kochi'],
        'build_type': ['Residential', 'Commercial', 'Villa', 'Apartment', 'Residential', 'Commercial', 'Villa', 'Apartment'],
        'soil_type': ['Normal', 'Rocky', 'Soft', 'Normal', 'Soft', 'Rocky', 'Normal', 'Soft'],
        'finish_type': ['Standard', 'Premium', 'Luxury', 'Basic', 'Standard', 'Premium', 'Luxury', 'Basic'],
        'floors': [1, 5, 2, 10, 2, 4, 3, 8],
        'add_ons_count': [1, 2, 3, 0, 1, 4, 2, 1],
        'cost': [2000000, 5000000, 4500000, 6000000, 2800000, 8000000, 6500000, 7500000] # target
    }
    
    df = pd.DataFrame(data)
    
    X = df.drop('cost', axis=1)
    y = df['cost']
    
    categorical_features = ['location', 'build_type', 'soil_type', 'finish_type']
    numerical_features = ['area', 'floors', 'add_ons_count']
    
    preprocessor = ColumnTransformer(
        transformers=[
            ('num', 'passthrough', numerical_features),
            ('cat', OneHotEncoder(handle_unknown='ignore'), categorical_features)
        ])
        
    pipeline = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('model', LinearRegression())
    ])
    
    pipeline.fit(X, y)
    
    model_path = os.path.join(os.path.dirname(__file__), 'budget_model.pkl')
    joblib.dump(pipeline, model_path)
    print(f"Model saved to {model_path}")

if __name__ == '__main__':
    train_baseline_model()
