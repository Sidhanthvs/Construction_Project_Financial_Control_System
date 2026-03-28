from pathlib import Path
import json
import joblib
import pandas as pd
from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt

from .train_model import (
    BASE_TOTAL_COST,
    COMPONENT_COLUMNS,
    DATASET_PATH,
    MODEL_FEATURES,
    append_estimate_to_dataset,
    estimate_base_component_costs,
    train_and_save_model,
)


MODEL_PATH = Path(__file__).resolve().parent / "construction_model.pkl"
TRAINING_SOURCE_PATH = Path(__file__).resolve().parent / "train_model.py"

TOTAL_AREA_MIN = 600
TOTAL_AREA_MAX = 10000
FLOORS_MIN = 1
FLOORS_MAX = 4

ROOFING_MULTIPLIER = {
    "rcc_slab": 1.00,
    "gi_sheet": 0.90,
    "wood_tiles": 0.96,
}

FLOORING_MULTIPLIER = {
    "cement_finish": 0.88,
    "tiles": 1.00,
    "marble": 1.12,
    "granite": 1.16,
}

WALL_MULTIPLIER = {
    "cement_blocks": 1.00,
    "mud_bricks": 0.96,
    "laterite_stone": 1.05,
}

LEVEL_MULTIPLIER = {
    "basic": 0.92,
    "standard": 1.00,
    "premium": 1.10,
}

SITE_ACCESS_MULTIPLIER = {
    "easy_vehicle": 1.00,
    "limited_vehicle": 1.02,
    "hard_access": 1.04,
}

BRAND_MULTIPLIER = {
    "budget": 0.97,
    "midrange": 1.00,
    "premium": 1.05,
}

WOOD_WINDOW_COST = {
    "economy": 12_000,
    "standard": 22_000,
    "premium": 38_000,
}

WOOD_DOOR_COST = {
    "economy": 10_000,
    "standard": 18_000,
    "premium": 32_000,
}

TANK_COST = {
    "1000": 25_000,
    "2000": 45_000,
    "5000": 95_000,
}

ROOFING_TIMELINE_ADJUSTMENT = {
    "rcc_slab": 0.40,
    "gi_sheet": -0.30,
    "wood_tiles": -0.05,
}

FLOORING_TIMELINE_ADJUSTMENT = {
    "cement_finish": -0.10,
    "tiles": 0.00,
    "marble": 0.20,
    "granite": 0.30,
}

WALL_TIMELINE_ADJUSTMENT = {
    "cement_blocks": 0.00,
    "mud_bricks": -0.05,
    "laterite_stone": 0.20,
}

SITE_ACCESS_TIMELINE_ADJUSTMENT = {
    "easy_vehicle": 0.00,
    "limited_vehicle": 0.35,
    "hard_access": 0.75,
}

LEVEL_TIMELINE_ADJUSTMENT = {
    "basic": -0.05,
    "standard": 0.00,
    "premium": 0.20,
}

WOODWORK_TIMELINE_ADJUSTMENT = {
    "economy": -0.05,
    "standard": 0.00,
    "premium": 0.25,
}

WATER_TANK_TIMELINE_ADJUSTMENT = {
    "1000": 0.00,
    "2000": 0.05,
    "5000": 0.15,
}

BRAND_TIMELINE_ADJUSTMENT = {
    "budget": -0.03,
    "midrange": 0.00,
    "premium": 0.08,
}

FLOOR_TIMELINE_ADJUSTMENT = {
    1: 0.00,
    2: 0.35,
    3: 0.75,
    4: 1.15,
}

DISPLAY_LABELS = {
    "roofing_type": {
        "rcc_slab": "RCC Slab",
        "gi_sheet": "GI Sheet Structure",
        "wood_tiles": "Wood + Tile Structure",
    },
    "flooring_type": {
        "cement_finish": "Cement Finish",
        "tiles": "Tiles",
        "marble": "Marble",
        "granite": "Granite",
    },
    "wall_type": {
        "cement_blocks": "Blocks (Cement)",
        "mud_bricks": "Bricks (Mud)",
        "laterite_stone": "Laterite Stone",
    },
    "site_access": {
        "easy_vehicle": "Easy Vehicle Access",
        "limited_vehicle": "Limited Vehicle Access",
        "hard_access": "Hard Access",
    },
    "land_condition": {
        "stable": "Stable (No Leveling)",
        "needs_leveling": "Needs Leveling",
    },
    "foundation": {
        0: "Shallow",
        1: "Footing",
        2: "Pile / Blackstone Type",
    },
    "quality": {
        0: "Standard",
        1: "Medium",
        2: "Premium",
    },
    "electrical_level": {
        "basic": "Basic",
        "standard": "Standard",
        "premium": "Premium",
    },
    "plumbing_level": {
        "basic": "Basic",
        "standard": "Standard",
        "premium": "Premium",
    },
    "woodwork_tier": {
        "economy": "Economy",
        "standard": "Standard",
        "premium": "Premium",
    },
}

BASELINE_SELECTIONS = {
    "wall_type": "cement_blocks",
    "roofing_type": "rcc_slab",
    "flooring_type": "tiles",
    "site_access": "easy_vehicle",
    "water_tank_size": "2000",
    "electrical_level": "standard",
    "plumbing_level": "standard",
    "cement_brand_tier": "midrange",
    "steel_brand_tier": "midrange",
    "electrical_brand_tier": "midrange",
    "plumbing_brand_tier": "midrange",
    "bedroom_count": 2,
    "living_room_count": 1,
    "guest_room_count": 1,
    "other_room_count": 0,
    "windows_per_room": 2,
    "woodwork_tier": "standard",
}

ELECTRICAL_SHARE = 0.45
PLUMBING_SHARE = 0.55

CEMENT_BRAND_SENSITIVITY = {
    "foundation_cost": 0.35,
    "wall_and_frame_cost": 0.40,
    "roof_structure_cost": 0.18,
    "plastering_cost": 0.35,
    "flooring_cost": 0.10,
}

STEEL_BRAND_SENSITIVITY = {
    "foundation_cost": 0.18,
    "roof_structure_cost": 0.38,
}

SITE_ACCESS_SENSITIVITY = {
    "foundation_cost": 1.00,
    "wall_and_frame_cost": 0.55,
    "roof_structure_cost": 0.75,
    "wiring_and_plumbing_cost": 0.25,
    "misc_cost": 0.70,
}



def load_model():
    dataset_exists = DATASET_PATH.exists()
    model_exists = MODEL_PATH.exists()
    source_newer_than_dataset = dataset_exists and (TRAINING_SOURCE_PATH.stat().st_mtime > DATASET_PATH.stat().st_mtime)
    needs_retrain = (
        (not model_exists)
        or (not dataset_exists)
        or (MODEL_PATH.stat().st_mtime < TRAINING_SOURCE_PATH.stat().st_mtime)
        or (MODEL_PATH.stat().st_mtime < DATASET_PATH.stat().st_mtime)
    )
    if needs_retrain:
        train_and_save_model(rebuild_dataset=(not dataset_exists) or source_newer_than_dataset)
    return joblib.load(MODEL_PATH)


def coerce_choice(value, choices, default):
    return value if value in choices else default


def sanitize_counts(*counts):
    return [max(int(count), 0) for count in counts]


def calculate_opening_counts(
    bedroom_count,
    living_room_count,
    guest_room_count,
    other_room_count,
    windows_per_room,
):
    room_count = bedroom_count + living_room_count + guest_room_count + other_room_count
    room_count = max(room_count, 1)
    windows_per_room = 1 if windows_per_room == 1 else 2

    # Each room gets 1 main door plus the house gets 1 entrance door.
    window_count = room_count * windows_per_room
    door_count = room_count + 1
    return room_count, windows_per_room, window_count, door_count


def calculate_woodwork_cost(window_count, door_count, woodwork_tier):
    return (
        window_count * WOOD_WINDOW_COST[woodwork_tier]
        + door_count * WOOD_DOOR_COST[woodwork_tier]
    )


def round_to_half_months(value):
    return round(value * 2) / 2


def format_month_value(value):
    return str(int(value)) if float(value).is_integer() else f"{value:.1f}"


def format_timeline_range(start_months, end_months):
    return f"{format_month_value(start_months)} to {format_month_value(end_months)} months"


def load_timeline_reference_dataset():
    if not DATASET_PATH.exists():
        return None

    try:
        return pd.read_csv(DATASET_PATH, usecols=[*MODEL_FEATURES, "total_cost"])
    except (FileNotFoundError, ValueError, pd.errors.EmptyDataError):
        return None


def get_timeline_reference_rows(dataset, total_area, floors, foundation, quality, land_condition):
    filters = [
        (
            (dataset["floors"] == floors)
            & (dataset["foundation_type"] == foundation)
            & (dataset["quality"] == quality)
            & (dataset["land_condition"] == land_condition)
        ),
        (
            (dataset["floors"] == floors)
            & (dataset["quality"] == quality)
            & (dataset["land_condition"] == land_condition)
        ),
        (dataset["floors"] == floors) & (dataset["land_condition"] == land_condition),
        dataset["floors"] == floors,
    ]

    for current_filter in filters:
        filtered = dataset[current_filter].copy()
        if not filtered.empty:
            break
    else:
        filtered = dataset.copy()

    filtered["area_gap"] = (filtered["total_area"] - total_area).abs()
    nearest_count = min(36, len(filtered))
    return filtered.nsmallest(nearest_count, "area_gap")


def estimate_timeline_range(
    total_area,
    floors,
    foundation,
    quality,
    land_condition,
    roofing_type,
    flooring_type,
    wall_type,
    site_access,
    water_tank_size,
    electrical_level,
    plumbing_level,
    woodwork_tier,
    cement_brand_tier,
    steel_brand_tier,
    electrical_brand_tier,
    plumbing_brand_tier,
    room_count,
    window_count,
    door_count,
    base_component_total,
    adjusted_component_total,
):
    timeline_dataset = load_timeline_reference_dataset()
    reference_total_cost = BASE_TOTAL_COST

    if timeline_dataset is not None and not timeline_dataset.empty:
        reference_rows = get_timeline_reference_rows(
            timeline_dataset,
            total_area=total_area,
            floors=floors,
            foundation=foundation,
            quality=quality,
            land_condition=land_condition,
        )
        if not reference_rows.empty:
            reference_total_cost = float(reference_rows["total_cost"].median())

    dataset_scale = max(reference_total_cost / BASE_TOTAL_COST, 0.20)
    estimated_months = 2.40 + (2.60 * (dataset_scale ** 0.5))
    estimated_months += FLOOR_TIMELINE_ADJUSTMENT[floors]

    estimated_months += ROOFING_TIMELINE_ADJUSTMENT[roofing_type]
    estimated_months += FLOORING_TIMELINE_ADJUSTMENT[flooring_type]
    estimated_months += WALL_TIMELINE_ADJUSTMENT[wall_type]
    estimated_months += SITE_ACCESS_TIMELINE_ADJUSTMENT[site_access]
    estimated_months += LEVEL_TIMELINE_ADJUSTMENT[electrical_level]
    estimated_months += LEVEL_TIMELINE_ADJUSTMENT[plumbing_level]
    estimated_months += WOODWORK_TIMELINE_ADJUSTMENT[woodwork_tier]
    estimated_months += WATER_TANK_TIMELINE_ADJUSTMENT[water_tank_size]
    estimated_months += BRAND_TIMELINE_ADJUSTMENT[cement_brand_tier]
    estimated_months += BRAND_TIMELINE_ADJUSTMENT[steel_brand_tier]
    estimated_months += BRAND_TIMELINE_ADJUSTMENT[electrical_brand_tier]
    estimated_months += BRAND_TIMELINE_ADJUSTMENT[plumbing_brand_tier]

    baseline_room_count, _, baseline_window_count, baseline_door_count = calculate_opening_counts(
        BASELINE_SELECTIONS["bedroom_count"],
        BASELINE_SELECTIONS["living_room_count"],
        BASELINE_SELECTIONS["guest_room_count"],
        BASELINE_SELECTIONS["other_room_count"],
        BASELINE_SELECTIONS["windows_per_room"],
    )

    estimated_months += max(room_count - baseline_room_count, 0) * 0.12
    estimated_months += max(window_count - baseline_window_count, 0) * 0.02
    estimated_months += max(door_count - baseline_door_count, 0) * 0.03

    if floors > 1 and (total_area / floors) < 900:
        estimated_months += 0.15 * (floors - 1)

    option_complexity_ratio = adjusted_component_total / base_component_total if base_component_total else 1.0
    estimated_months += (option_complexity_ratio - 1.0) * 1.80

    uncertainty_range = 0.90
    if land_condition == "needs_leveling":
        uncertainty_range += 0.15
    if site_access != "easy_vehicle":
        uncertainty_range += 0.15
    if floors >= 3:
        uncertainty_range += 0.10
    if quality == 2:
        uncertainty_range += 0.10
    if option_complexity_ratio > 1.12:
        uncertainty_range += 0.10

    timeline_start = max(2.5, round_to_half_months(estimated_months - (uncertainty_range / 2)))
    timeline_end = max(timeline_start + 0.5, round_to_half_months(estimated_months + (uncertainty_range / 2)))

    timeline_drivers = []
    if total_area >= 3000:
        timeline_drivers.append("larger built-up area")
    if floors >= 2:
        timeline_drivers.append(f"{floors} floors")
    if land_condition == "needs_leveling":
        timeline_drivers.append("land leveling")
    if site_access != "easy_vehicle":
        timeline_drivers.append(DISPLAY_LABELS["site_access"][site_access].lower())
    if roofing_type == "rcc_slab":
        timeline_drivers.append("RCC slab curing")
    if flooring_type in {"marble", "granite"} or woodwork_tier == "premium":
        timeline_drivers.append("finish-intensive work")
    if electrical_level == "premium" or plumbing_level == "premium":
        timeline_drivers.append("premium services fit-out")

    if timeline_drivers:
        timeline_note = "Timeline adjusted for " + ", ".join(timeline_drivers[:4]) + "."
    else:
        timeline_note = "Timeline is based on project size, structure, and selected finishes."

    return {
        "timeline": format_timeline_range(timeline_start, timeline_end),
        "timeline_start_months": timeline_start,
        "timeline_end_months": timeline_end,
        "timeline_note": timeline_note,
    }


def split_total_into_items(total, weighted_items):
    total_weight = sum(weight for _, weight in weighted_items) or 1.0
    allocated = 0.0
    items = []

    for index, (name, weight) in enumerate(weighted_items):
        if index == len(weighted_items) - 1:
            value = round(total - allocated, 2)
        else:
            value = round(total * (weight / total_weight), 2)
            allocated += value
        items.append({"name": name, "value": max(value, 0.0)})

    return items


def build_detailed_breakdown(
    scaled_component_costs,
    scaled_detail_costs,
    foundation,
    land_condition,
    wall_type,
    roofing_type,
    flooring_type,
    electrical_level,
    plumbing_level,
    water_tank_size,
    woodwork_tier,
    site_access,
    window_count,
    door_count,
):
    breakdown_items = []

    site_share = 0.10
    if land_condition == "needs_leveling":
        site_share += 0.12
    site_share += {"easy_vehicle": 0.00, "limited_vehicle": 0.03, "hard_access": 0.06}[site_access]
    site_share = min(site_share, 0.32)

    breakdown_items.extend(
        split_total_into_items(
            scaled_component_costs["foundation_cost"],
            [
                (f"Site preparation ({DISPLAY_LABELS['land_condition'][land_condition]})", site_share),
                (f"Foundation works ({DISPLAY_LABELS['foundation'][foundation]})", 1.0 - site_share),
            ],
        )
    )

    frame_share = {"cement_blocks": 0.26, "mud_bricks": 0.22, "laterite_stone": 0.30}[wall_type]
    breakdown_items.extend(
        split_total_into_items(
            scaled_component_costs["wall_and_frame_cost"],
            [
                (f"Wall masonry ({DISPLAY_LABELS['wall_type'][wall_type]})", 1.0 - frame_share),
                ("Door and window frames", frame_share),
            ],
        )
    )

    roof_finish_share = {"rcc_slab": 0.28, "gi_sheet": 0.46, "wood_tiles": 0.52}[roofing_type]
    breakdown_items.extend(
        split_total_into_items(
            scaled_component_costs["roof_structure_cost"],
            [
                ("Structural RCC beams and lintels", 1.0 - roof_finish_share),
                (f"Roofing installation ({DISPLAY_LABELS['roofing_type'][roofing_type]})", roof_finish_share),
            ],
        )
    )

    breakdown_items.extend(
        split_total_into_items(
            scaled_component_costs["plastering_cost"],
            [
                ("Internal plastering and surface prep", 0.58),
                ("External plastering and finish coat", 0.42),
            ],
        )
    )

    flooring_finish_share = {"cement_finish": 0.40, "tiles": 0.52, "marble": 0.60, "granite": 0.64}[flooring_type]
    breakdown_items.extend(
        split_total_into_items(
            scaled_component_costs["flooring_cost"],
            [
                ("Floor base and bedding", 1.0 - flooring_finish_share),
                (f"Floor finish ({DISPLAY_LABELS['flooring_type'][flooring_type]})", flooring_finish_share),
            ],
        )
    )

    breakdown_items.append(
        {
            "name": f"Electrical works ({DISPLAY_LABELS['electrical_level'][electrical_level]})",
            "value": round(scaled_detail_costs["electrical_cost"], 2),
        }
    )
    breakdown_items.append(
        {
            "name": f"Plumbing and sanitary works ({DISPLAY_LABELS['plumbing_level'][plumbing_level]}, {water_tank_size} L tank)",
            "value": round(scaled_detail_costs["plumbing_and_tank_cost"], 2),
        }
    )
    breakdown_items.append(
        {
            "name": f"Woodwork and joinery ({DISPLAY_LABELS['woodwork_tier'][woodwork_tier]}, {window_count} windows, {door_count} doors)",
            "value": round(scaled_detail_costs["woodwork_cost"], 2),
        }
    )
    breakdown_items.append(
        {
            "name": "Painting, fixtures, and general overheads",
            "value": round(scaled_detail_costs["general_misc_cost"], 2),
        }
    )

    return breakdown_items


def build_adjusted_component_costs(
    base_components,
    wall_type,
    roofing_type,
    flooring_type,
    site_access,
    water_tank_size,
    electrical_level,
    plumbing_level,
    cement_brand_tier,
    steel_brand_tier,
    electrical_brand_tier,
    plumbing_brand_tier,
    bedroom_count,
    living_room_count,
    guest_room_count,
    other_room_count,
    windows_per_room,
    woodwork_tier,
):
    adjusted = {name: float(value) for name, value in base_components.items()}

    adjusted["wall_and_frame_cost"] *= WALL_MULTIPLIER[wall_type]
    adjusted["roof_structure_cost"] *= ROOFING_MULTIPLIER[roofing_type]
    adjusted["flooring_cost"] *= FLOORING_MULTIPLIER[flooring_type]

    cement_delta = BRAND_MULTIPLIER[cement_brand_tier] - 1.0
    steel_delta = BRAND_MULTIPLIER[steel_brand_tier] - 1.0
    access_delta = SITE_ACCESS_MULTIPLIER[site_access] - 1.0

    for component, sensitivity in CEMENT_BRAND_SENSITIVITY.items():
        adjusted[component] *= 1.0 + (cement_delta * sensitivity)

    for component, sensitivity in STEEL_BRAND_SENSITIVITY.items():
        adjusted[component] *= 1.0 + (steel_delta * sensitivity)

    for component, sensitivity in SITE_ACCESS_SENSITIVITY.items():
        adjusted[component] *= 1.0 + (access_delta * sensitivity)

    wiring_and_plumbing_cost = adjusted["wiring_and_plumbing_cost"]
    electrical_cost = wiring_and_plumbing_cost * ELECTRICAL_SHARE
    plumbing_cost = wiring_and_plumbing_cost * PLUMBING_SHARE

    electrical_cost *= LEVEL_MULTIPLIER[electrical_level]
    electrical_cost *= BRAND_MULTIPLIER[electrical_brand_tier]
    plumbing_cost *= LEVEL_MULTIPLIER[plumbing_level]
    plumbing_cost *= BRAND_MULTIPLIER[plumbing_brand_tier]

    adjusted["wiring_and_plumbing_cost"] = electrical_cost + plumbing_cost

    current_room_count, windows_per_room, window_count, door_count = calculate_opening_counts(
        bedroom_count,
        living_room_count,
        guest_room_count,
        other_room_count,
        windows_per_room,
    )
    _, _, baseline_window_count, baseline_door_count = calculate_opening_counts(
        BASELINE_SELECTIONS["bedroom_count"],
        BASELINE_SELECTIONS["living_room_count"],
        BASELINE_SELECTIONS["guest_room_count"],
        BASELINE_SELECTIONS["other_room_count"],
        BASELINE_SELECTIONS["windows_per_room"],
    )

    current_woodwork_cost = calculate_woodwork_cost(window_count, door_count, woodwork_tier)
    baseline_woodwork_cost = calculate_woodwork_cost(
        baseline_window_count,
        baseline_door_count,
        BASELINE_SELECTIONS["woodwork_tier"],
    )
    adjusted["misc_cost"] += current_woodwork_cost - baseline_woodwork_cost

    adjusted["wiring_and_plumbing_cost"] += (
        TANK_COST[water_tank_size] - TANK_COST[BASELINE_SELECTIONS["water_tank_size"]]
    )

    detail_costs = {
        "electrical_cost": round(electrical_cost, 2),
        "plumbing_and_tank_cost": round(adjusted["wiring_and_plumbing_cost"] - electrical_cost, 2),
        "woodwork_cost": round(current_woodwork_cost, 2),
        "general_misc_cost": round(max(adjusted["misc_cost"] - current_woodwork_cost, 0.0), 2),
    }

    return (
        {name: round(max(value, 0.0), 2) for name, value in adjusted.items()},
        detail_costs,
        current_room_count,
        windows_per_room,
        window_count,
        door_count,
    )


def index(request):
    return render(request, "index.html")


@csrf_exempt
def predict_cost(request):
    if request.method != "POST":
        return render(request, "index.html") if request.headers.get('Accept') == 'text/html' else JsonResponse({"error": "POST request required"}, status=400)

    # Handle JSON requests
    is_json = request.content_type == 'application/json'
    if is_json:
        try:
            data = json.loads(request.body)
        except json.JSONDecodeError:
            return JsonResponse({"error": "Invalid JSON"}, status=400)
        get_value = lambda key, default: data.get(key, default)
    else:
        get_value = lambda key, default: request.POST.get(key, default)

    try:
        total_area = float(get_value("area", 0))
        floors = int(get_value("floors", 0))
        foundation = int(get_value("foundation", 1))
        quality = int(get_value("quality", 1))

        if not (TOTAL_AREA_MIN <= total_area <= TOTAL_AREA_MAX):
            error_msg = f"Enter total built-up area between {TOTAL_AREA_MIN} and {TOTAL_AREA_MAX} sq ft."
            return JsonResponse({"error": error_msg}, status=400) if is_json else render(request, "result.html", {"error": error_msg})

        if not (FLOORS_MIN <= floors <= FLOORS_MAX):
            error_msg = f"Floors must be between {FLOORS_MIN} and {FLOORS_MAX}."
            return JsonResponse({"error": error_msg}, status=400) if is_json else render(request, "result.html", {"error": error_msg})

        if foundation not in (0, 1, 2) or quality not in (0, 1, 2):
            error_msg = "Choose a valid foundation type and quality."
            return JsonResponse({"error": error_msg}, status=400) if is_json else render(request, "result.html", {"error": error_msg})

        land_condition = coerce_choice(
            get_value("land_condition", "stable"),
            DISPLAY_LABELS["land_condition"].keys(),
            "stable",
        )
        roofing_type = coerce_choice(
            get_value("roofing_type", BASELINE_SELECTIONS["roofing_type"]),
            DISPLAY_LABELS["roofing_type"].keys(),
            BASELINE_SELECTIONS["roofing_type"],
        )
        flooring_type = coerce_choice(
            get_value("flooring_type", BASELINE_SELECTIONS["flooring_type"]),
            DISPLAY_LABELS["flooring_type"].keys(),
            BASELINE_SELECTIONS["flooring_type"],
        )
        wall_type = coerce_choice(
            get_value("wall_type", BASELINE_SELECTIONS["wall_type"]),
            DISPLAY_LABELS["wall_type"].keys(),
            BASELINE_SELECTIONS["wall_type"],
        )
        site_access = coerce_choice(
            get_value("site_access", BASELINE_SELECTIONS["site_access"]),
            DISPLAY_LABELS["site_access"].keys(),
            BASELINE_SELECTIONS["site_access"],
        )
        water_tank_size = coerce_choice(
            get_value("water_tank_size", BASELINE_SELECTIONS["water_tank_size"]),
            TANK_COST.keys(),
            BASELINE_SELECTIONS["water_tank_size"],
        )
        electrical_level = coerce_choice(
            get_value("electrical_level", BASELINE_SELECTIONS["electrical_level"]),
            DISPLAY_LABELS["electrical_level"].keys(),
            BASELINE_SELECTIONS["electrical_level"],
        )
        plumbing_level = coerce_choice(
            get_value("plumbing_level", BASELINE_SELECTIONS["plumbing_level"]),
            DISPLAY_LABELS["plumbing_level"].keys(),
            BASELINE_SELECTIONS["plumbing_level"],
        )
        woodwork_tier = coerce_choice(
            get_value("woodwork_tier", BASELINE_SELECTIONS["woodwork_tier"]),
            DISPLAY_LABELS["woodwork_tier"].keys(),
            BASELINE_SELECTIONS["woodwork_tier"],
        )

        cement_brand_tier = coerce_choice(
            get_value("cement_brand_tier", BASELINE_SELECTIONS["cement_brand_tier"]),
            BRAND_MULTIPLIER.keys(),
            BASELINE_SELECTIONS["cement_brand_tier"],
        )
        steel_brand_tier = coerce_choice(
            get_value("steel_brand_tier", BASELINE_SELECTIONS["steel_brand_tier"]),
            BRAND_MULTIPLIER.keys(),
            BASELINE_SELECTIONS["steel_brand_tier"],
        )
        electrical_brand_tier = coerce_choice(
            get_value("electrical_brand_tier", BASELINE_SELECTIONS["electrical_brand_tier"]),
            BRAND_MULTIPLIER.keys(),
            BASELINE_SELECTIONS["electrical_brand_tier"],
        )
        plumbing_brand_tier = coerce_choice(
            get_value("plumbing_brand_tier", BASELINE_SELECTIONS["plumbing_brand_tier"]),
            BRAND_MULTIPLIER.keys(),
            BASELINE_SELECTIONS["plumbing_brand_tier"],
        )

        bedroom_count, living_room_count, guest_room_count, other_room_count = sanitize_counts(
            get_value("bedroom_count", BASELINE_SELECTIONS["bedroom_count"]),
            get_value("living_room_count", BASELINE_SELECTIONS["living_room_count"]),
            get_value("guest_room_count", BASELINE_SELECTIONS["guest_room_count"]),
            get_value("other_room_count", BASELINE_SELECTIONS["other_room_count"]),
        )
        windows_per_room = int(get_value("windows_per_room", BASELINE_SELECTIONS["windows_per_room"]))

        land_condition_feature = 1 if land_condition == "needs_leveling" else 0
        current_model = load_model()
        features = pd.DataFrame(
            [[total_area, floors, foundation, quality, land_condition_feature]],
            columns=MODEL_FEATURES,
        )
        model_base_cost = float(current_model.predict(features)[0])

        base_component_costs = estimate_base_component_costs(
            total_area=total_area,
            floors=floors,
            foundation_type=foundation,
            quality=quality,
            land_condition=land_condition_feature,
        )
        adjusted_component_costs, detail_costs, room_count, windows_per_room, window_count, door_count = build_adjusted_component_costs(
            base_components=base_component_costs,
            wall_type=wall_type,
            roofing_type=roofing_type,
            flooring_type=flooring_type,
            site_access=site_access,
            water_tank_size=water_tank_size,
            electrical_level=electrical_level,
            plumbing_level=plumbing_level,
            cement_brand_tier=cement_brand_tier,
            steel_brand_tier=steel_brand_tier,
            electrical_brand_tier=electrical_brand_tier,
            plumbing_brand_tier=plumbing_brand_tier,
            bedroom_count=bedroom_count,
            living_room_count=living_room_count,
            guest_room_count=guest_room_count,
            other_room_count=other_room_count,
            windows_per_room=windows_per_room,
            woodwork_tier=woodwork_tier,
        )

        base_component_total = sum(base_component_costs.values())
        adjusted_component_total = sum(adjusted_component_costs.values())
        adjustment_factor = adjusted_component_total / base_component_total if base_component_total else 1.0
        predicted_cost = round(model_base_cost * adjustment_factor, 2)

        scaling_factor = predicted_cost / adjusted_component_total if adjusted_component_total else 0.0
        scaled_component_costs = {
            component: round(adjusted_component_costs[component] * scaling_factor, 2)
            for component in COMPONENT_COLUMNS
        }
        scaled_detail_costs = {
            name: round(value * scaling_factor, 2)
            for name, value in detail_costs.items()
        }
        breakdown_items = build_detailed_breakdown(
            scaled_component_costs=scaled_component_costs,
            scaled_detail_costs=scaled_detail_costs,
            foundation=foundation,
            land_condition=land_condition,
            wall_type=wall_type,
            roofing_type=roofing_type,
            flooring_type=flooring_type,
            electrical_level=electrical_level,
            plumbing_level=plumbing_level,
            water_tank_size=water_tank_size,
            woodwork_tier=woodwork_tier,
            site_access=site_access,
            window_count=window_count,
            door_count=door_count,
        )

        per_floor_area = round(total_area / floors, 2)
        option_adjustment = round(predicted_cost - model_base_cost, 2)
        adjustment_label = "increase" if option_adjustment >= 0 else "reduction"
        timeline_data = estimate_timeline_range(
            total_area=total_area,
            floors=floors,
            foundation=foundation,
            quality=quality,
            land_condition=land_condition,
            roofing_type=roofing_type,
            flooring_type=flooring_type,
            wall_type=wall_type,
            site_access=site_access,
            water_tank_size=water_tank_size,
            electrical_level=electrical_level,
            plumbing_level=plumbing_level,
            woodwork_tier=woodwork_tier,
            cement_brand_tier=cement_brand_tier,
            steel_brand_tier=steel_brand_tier,
            electrical_brand_tier=electrical_brand_tier,
            plumbing_brand_tier=plumbing_brand_tier,
            room_count=room_count,
            window_count=window_count,
            door_count=door_count,
            base_component_total=base_component_total,
            adjusted_component_total=adjusted_component_total,
        )

        append_estimate_to_dataset(
            {
                "total_area": round(total_area, 2),
                "floors": floors,
                "foundation_type": foundation,
                "quality": quality,
                "land_condition": land_condition_feature,
                **scaled_component_costs,
                "total_cost": predicted_cost,
            }
        )

        context = {
            "predicted_cost": predicted_cost,
            "option_adjustment": abs(option_adjustment),
            "adjustment_label": adjustment_label,
            "total_area": round(total_area, 2),
            "per_floor_area": per_floor_area,
            **timeline_data,
            "cost_note": "The base ML estimate is adjusted once using your selected materials, fittings, and room-based woodwork choices.",
            "dataset_note": "This estimate was appended to the dataset for future retraining.",
            "bedroom_count": bedroom_count,
            "living_room_count": living_room_count,
            "guest_room_count": guest_room_count,
            "other_room_count": other_room_count,
            "room_count": room_count,
            "windows_per_room": windows_per_room,
            "window_count": window_count,
            "door_count": door_count,
            "woodwork_tier": DISPLAY_LABELS["woodwork_tier"].get(woodwork_tier, woodwork_tier),
            "breakdown_items": breakdown_items,
            "selected_options": {
                "foundation": DISPLAY_LABELS["foundation"].get(foundation, foundation),
                "quality": DISPLAY_LABELS["quality"].get(quality, quality),
                "roofing_type": DISPLAY_LABELS["roofing_type"].get(roofing_type, roofing_type),
                "flooring_type": DISPLAY_LABELS["flooring_type"].get(flooring_type, flooring_type),
                "wall_type": DISPLAY_LABELS["wall_type"].get(wall_type, wall_type),
                "site_access": DISPLAY_LABELS["site_access"].get(site_access, site_access),
                "land_condition": DISPLAY_LABELS["land_condition"].get(land_condition, land_condition),
                "water_tank_size": water_tank_size,
                "electrical_level": DISPLAY_LABELS["electrical_level"].get(electrical_level, electrical_level),
                "plumbing_level": DISPLAY_LABELS["plumbing_level"].get(plumbing_level, plumbing_level),
            },
        }
        
        if is_json:
            labor_cost = round(predicted_cost - adjusted_component_total, 2)
            labor_rate = round((labor_cost / adjusted_component_total * 100), 2) if adjusted_component_total else 0

            return JsonResponse({
                "predicted_cost": predicted_cost,
                "base_cost": model_base_cost,
                "cost_before_labor": adjusted_component_total,
                "plan_drawing_cost": 0,
                "land_leveling_cost": 0,
                "labor_cost": labor_cost,
                "labor_rate": labor_rate,
                "built_up_area": total_area,
                "timeline": timeline_data.get("timeline", ""),
                "timeline_months_min": int(timeline_data.get("timeline_start_months", 0)),
                "timeline_months_max": int(timeline_data.get("timeline_end_months", 0)),
                "timeline_string": timeline_data.get("timeline_note", ""),
                "bedroom_count": bedroom_count,
                "living_room_count": living_room_count,
                "guest_room_count": guest_room_count,
                "other_room_count": other_room_count,
                "room_count": room_count,
                "windows_per_room": windows_per_room,
                "window_count": window_count,
                "door_count": door_count,
                "woodwork_tier": woodwork_tier,
                "breakdown_items": breakdown_items,
                "selected_options": {
                    "roofing_type": roofing_type,
                    "flooring_type": flooring_type,
                    "wall_type": wall_type,
                    "site_access": site_access,
                    "land_condition": land_condition,
                    "water_tank_size": water_tank_size,
                    "electrical_level": electrical_level,
                    "plumbing_level": plumbing_level,
                },
            })
        
        return render(request, "result.html", context)
    except (TypeError, ValueError) as e:
        error_msg = "Invalid input. Please enter valid values."
        return JsonResponse({"error": error_msg}, status=400) if is_json else render(request, "result.html", {"error": error_msg})
