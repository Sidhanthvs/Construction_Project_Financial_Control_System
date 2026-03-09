import os
import joblib
import pandas as pd

from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "construction_model.pkl")


def train_and_save_model():

    data = {
        "area": [
            800,1000,1200,1500,1800,2200,2500,3000,900,1100,
            1300,1600,2000,2400,2700,3200,850,1050,1400,1700,
            2100,2600,2900,3400,950,1150,1450,1750,2300,2800
        ],

        "floors": [
            1,1,2,2,2,3,3,4,1,2,
            2,2,3,3,3,4,1,1,2,2,
            3,3,4,4,1,2,2,3,3,4
        ],

        "foundation_type": [
            0,1,1,2,0,2,1,2,0,1,
            1,2,0,2,1,2,0,1,1,2,
            0,2,1,2,0,1,1,2,2,2
        ],

        "quality": [
            0,1,1,2,0,2,1,2,0,1,
            1,2,0,2,1,2,0,1,1,2,
            0,2,1,2,0,1,1,2,2,2
        ],

        "land_condition": [
            0,0,1,1,0,1,0,1,0,1,
            1,0,1,0,1,0,0,1,0,1,
            1,0,1,0,0,1,0,1,1,0
        ],

        "total_cost": [
            40000,60000,85000,130000,110000,185000,195000,260000,50000,70000,
            90000,140000,170000,200000,220000,280000,45000,65000,100000,135000,
            180000,210000,240000,300000,55000,75000,105000,145000,205000,250000
        ]
    }

    df = pd.DataFrame(data)

    # Features and target
    X = df[["area","floors","foundation_type","quality","land_condition"]]
    y = df["total_cost"]

    # 80% Training / 20% Testing
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    # Random Forest Model
    model = RandomForestRegressor(
        n_estimators=200,
        random_state=42
    )

    model.fit(X_train, y_train)

    # Testing
    predictions = model.predict(X_test)

    score = r2_score(y_test, predictions)
    print("Model Accuracy (R2 Score):", score)

    # Save model
    joblib.dump(model, MODEL_PATH)
    print("Model saved to:", MODEL_PATH)


if __name__ == "__main__":
    train_and_save_model()
