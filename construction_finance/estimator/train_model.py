import argparse
from itertools import product
from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestRegressor


BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "construction_cost_dataset.csv"
MODEL_PATH = BASE_DIR / "construction_model.pkl"

MODEL_FEATURES = ["total_area", "floors", "foundation_type", "quality", "land_condition"]
COMPONENT_COLUMNS = [
    "foundation_cost",
    "wall_and_frame_cost",
    "roof_structure_cost",
    "plastering_cost",
    "flooring_cost",
    "wiring_and_plumbing_cost",
    "misc_cost",
]
DATASET_COLUMNS = [*MODEL_FEATURES, *COMPONENT_COLUMNS, "total_cost"]
COMPONENT_LABELS = {
    "foundation_cost": "Foundation and site preparation",
    "wall_and_frame_cost": "Walls, doors, and frames",
    "roof_structure_cost": "Roof and structural works",
    "plastering_cost": "Plastering works",
    "flooring_cost": "Flooring works",
    "wiring_and_plumbing_cost": "Wiring and plumbing",
    "misc_cost": "Miscellaneous and woodwork",
}

BASE_TOTAL_AREA_SQFT = 2000
BASE_TOTAL_COST = 4_091_250.0

# Source component totals are taken from the 2000 sq.ft estimate supplied by the user.
# The sum of the raw line items is Rs. 4,091,750, while the stated overall total is
# Rs. 4,091,250. We preserve the user's stated total and normalize the component shares
# to that final amount for the training dataset.
SOURCE_COMPONENT_COSTS = {
    "foundation_cost": 244_000.0,
    "wall_and_frame_cost": 491_250.0,
    "roof_structure_cost": 760_500.0,
    "plastering_cost": 435_000.0,
    "flooring_cost": 410_500.0,
    "wiring_and_plumbing_cost": 1_000_000.0,
    "misc_cost": 750_500.0,
}

_source_total = sum(SOURCE_COMPONENT_COSTS.values())
BASE_COMPONENT_COSTS = {
    column: BASE_TOTAL_COST * (value / _source_total)
    for column, value in SOURCE_COMPONENT_COSTS.items()
}

AREA_VALUES = (*range(600, 10000, 70), 10000)
FLOOR_VALUES = (1, 2, 3, 4)
FOUNDATION_TYPE_VALUES = (0, 1, 2)
QUALITY_VALUES = (0, 1, 2)
LAND_CONDITION_VALUES = (0, 1)

# These floor multipliers assume the area input is total built-up area for the whole house.
# Additional floors add structural complexity, but they should not nearly double the cost
# for the same total area.
FLOOR_COMPONENT_MULTIPLIERS = {
    "foundation_cost": {1: 1.00, 2: 1.07, 3: 1.15, 4: 1.24},
    "wall_and_frame_cost": {1: 1.00, 2: 1.05, 3: 1.11, 4: 1.18},
    "roof_structure_cost": {1: 1.00, 2: 1.08, 3: 1.16, 4: 1.25},
    "plastering_cost": {1: 1.00, 2: 1.04, 3: 1.09, 4: 1.14},
    "flooring_cost": {1: 1.00, 2: 1.02, 3: 1.04, 4: 1.07},
    "wiring_and_plumbing_cost": {1: 1.00, 2: 1.05, 3: 1.10, 4: 1.15},
    "misc_cost": {1: 1.00, 2: 1.05, 3: 1.10, 4: 1.16},
}

FOUNDATION_COMPONENT_MULTIPLIERS = {
    "foundation_cost": {0: 0.92, 1: 1.00, 2: 1.10},
    "wall_and_frame_cost": {0: 0.99, 1: 1.00, 2: 1.02},
    "roof_structure_cost": {0: 0.99, 1: 1.00, 2: 1.03},
    "plastering_cost": {0: 1.00, 1: 1.00, 2: 1.01},
    "flooring_cost": {0: 1.00, 1: 1.00, 2: 1.00},
    "wiring_and_plumbing_cost": {0: 1.00, 1: 1.00, 2: 1.01},
    "misc_cost": {0: 0.99, 1: 1.00, 2: 1.01},
}

QUALITY_COMPONENT_MULTIPLIERS = {
    "foundation_cost": {0: 0.97, 1: 1.00, 2: 1.04},
    "wall_and_frame_cost": {0: 0.95, 1: 1.00, 2: 1.09},
    "roof_structure_cost": {0: 0.95, 1: 1.00, 2: 1.10},
    "plastering_cost": {0: 0.95, 1: 1.00, 2: 1.09},
    "flooring_cost": {0: 0.92, 1: 1.00, 2: 1.16},
    "wiring_and_plumbing_cost": {0: 0.92, 1: 1.00, 2: 1.16},
    "misc_cost": {0: 0.93, 1: 1.00, 2: 1.12},
}

LAND_COMPONENT_MULTIPLIERS = {
    "foundation_cost": {0: 1.00, 1: 1.08},
    "wall_and_frame_cost": {0: 1.00, 1: 1.01},
    "roof_structure_cost": {0: 1.00, 1: 1.01},
    "plastering_cost": {0: 1.00, 1: 1.01},
    "flooring_cost": {0: 1.00, 1: 1.00},
    "wiring_and_plumbing_cost": {0: 1.00, 1: 1.01},
    "misc_cost": {0: 1.00, 1: 1.05},
}


def clamp_supported_inputs(total_area, floors, foundation_type, quality, land_condition):
    total_area = max(float(total_area), 300.0)
    floors = min(max(int(floors), min(FLOOR_VALUES)), max(FLOOR_VALUES))
    foundation_type = min(max(int(foundation_type), min(FOUNDATION_TYPE_VALUES)), max(FOUNDATION_TYPE_VALUES))
    quality = min(max(int(quality), min(QUALITY_VALUES)), max(QUALITY_VALUES))
    land_condition = min(max(int(land_condition), min(LAND_CONDITION_VALUES)), max(LAND_CONDITION_VALUES))
    return total_area, floors, foundation_type, quality, land_condition


def estimate_base_component_costs(total_area, floors, foundation_type, quality, land_condition):
    total_area, floors, foundation_type, quality, land_condition = clamp_supported_inputs(
        total_area,
        floors,
        foundation_type,
        quality,
        land_condition,
    )

    area_scale = total_area / BASE_TOTAL_AREA_SQFT
    component_costs = {}

    for component in COMPONENT_COLUMNS:
        component_costs[component] = round(
            BASE_COMPONENT_COSTS[component]
            * area_scale
            * FLOOR_COMPONENT_MULTIPLIERS[component][floors]
            * FOUNDATION_COMPONENT_MULTIPLIERS[component][foundation_type]
            * QUALITY_COMPONENT_MULTIPLIERS[component][quality]
            * LAND_COMPONENT_MULTIPLIERS[component][land_condition],
            2,
        )

    return component_costs


def build_training_dataset():
    rows = []

    for total_area, floors, foundation_type, quality, land_condition in product(
        AREA_VALUES,
        FLOOR_VALUES,
        FOUNDATION_TYPE_VALUES,
        QUALITY_VALUES,
        LAND_CONDITION_VALUES,
    ):
        component_costs = estimate_base_component_costs(
            total_area=total_area,
            floors=floors,
            foundation_type=foundation_type,
            quality=quality,
            land_condition=land_condition,
        )

        rows.append(
            {
                "total_area": total_area,
                "floors": floors,
                "foundation_type": foundation_type,
                "quality": quality,
                "land_condition": land_condition,
                **component_costs,
                "total_cost": round(sum(component_costs.values()), 2),
            }
        )

    return pd.DataFrame(rows)


def save_training_dataset(dataset_path=DATASET_PATH):
    dataset_path = Path(dataset_path)
    dataframe = build_training_dataset()
    dataframe.to_csv(dataset_path, index=False)
    return dataframe


def append_estimate_to_dataset(row, dataset_path=DATASET_PATH):
    dataset_path = Path(dataset_path)

    if not dataset_path.exists():
        save_training_dataset(dataset_path)

    row_frame = pd.DataFrame([{column: row[column] for column in DATASET_COLUMNS}], columns=DATASET_COLUMNS)
    row_frame.to_csv(dataset_path, mode="a", header=False, index=False)


def train_and_save_model(dataset_path=DATASET_PATH, model_path=MODEL_PATH, rebuild_dataset=False):
    dataset_path = Path(dataset_path)
    model_path = Path(model_path)

    if rebuild_dataset or (not dataset_path.exists()):
        dataframe = save_training_dataset(dataset_path)
    else:
        dataframe = pd.read_csv(dataset_path)

    X = dataframe[MODEL_FEATURES]
    y = dataframe["total_cost"]

    model = RandomForestRegressor(
        n_estimators=80,
        max_depth=14,
        random_state=42,
        min_samples_leaf=1,
        n_jobs=1,
    )
    model.fit(X, y)

    joblib.dump(model, model_path)
    print(f"Dataset saved to: {dataset_path}")
    print(f"Rows written: {len(dataframe)}")
    print(f"Model saved to: {model_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train the construction cost model.")
    parser.add_argument(
        "--rebuild-dataset",
        action="store_true",
        help="Regenerate the synthetic base dataset before training.",
    )
    args = parser.parse_args()
    train_and_save_model(rebuild_dataset=args.rebuild_dataset)
