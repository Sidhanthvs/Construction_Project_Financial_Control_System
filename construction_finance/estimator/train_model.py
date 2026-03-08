import os

import joblib
import pandas as pd
from sklearn.linear_model import LinearRegression


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "construction_model.pkl")


def train_and_save_model():
    data = {
        "area": [800, 1000, 1200, 1500, 1800, 2200, 2500, 3000],
        "floors": [1, 1, 2, 2, 2, 3, 3, 4],
        "foundation_type": [0, 1, 1, 2, 0, 2, 1, 2],
        "quality": [0, 1, 1, 2, 0, 2, 1, 2],
        "land_condition": [0, 0, 1, 1, 0, 1, 0, 1],
        "total_cost": [40000, 60000, 85000, 130000, 110000, 185000, 195000, 260000],
    }

    df = pd.DataFrame(data)

    X = df[["area", "floors", "foundation_type", "quality", "land_condition"]]
    y = df["total_cost"]

    model = LinearRegression()
    model.fit(X, y)

    joblib.dump(model, MODEL_PATH)
    print(f"Model saved to: {MODEL_PATH}")


if __name__ == "__main__":
    train_and_save_model()
