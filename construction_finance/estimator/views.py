import json
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from django.contrib.auth.decorators import login_required
from django.http import HttpRequest, JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from .train_model import train_and_save_model


MODEL_PATH = Path(__file__).resolve().parent / "construction_model.pkl"
TRAINING_SOURCE_PATH = Path(__file__).resolve().parent / "train_model.py"


def load_model():
    if (not MODEL_PATH.exists()) or (
        MODEL_PATH.stat().st_mtime < TRAINING_SOURCE_PATH.stat().st_mtime
    ):
        train_and_save_model()
    return joblib.load(MODEL_PATH)


model = load_model()


ROOFING_MULTIPLIER = {
    "rcc_slab": 1.12,
    "gi_sheet": 1.0,
    "wood_tiles": 1.05,
}

FLOORING_MULTIPLIER = {
    "cement_finish": 1.0,
    "tiles": 1.08,
    "marble": 1.16,
    "granite": 1.2,
}

WALL_MULTIPLIER = {
    "cement_blocks": 1.02,
    "mud_bricks": 1.0,
    "laterite_stone": 1.06,
}

ELECTRICAL_MULTIPLIER = {
    "basic": 1.0,
    "standard": 1.04,
    "premium": 1.08,
}

PLUMBING_MULTIPLIER = {
    "basic": 1.0,
    "standard": 1.03,
    "premium": 1.07,
}

REACHABILITY_MULTIPLIER = {
    "easy_vehicle": 1.0,
    "limited_vehicle": 1.03,
    "hard_access": 1.07,
}

BRAND_MULTIPLIER = {
    "budget": 1.0,
    "midrange": 1.04,
    "premium": 1.08,
}

WOOD_WINDOW_COST = {
    "economy": 12000,
    "standard": 22000,
    "premium": 38000,
}

WOOD_DOOR_COST = {
    "economy": 10000,
    "standard": 18000,
    "premium": 32000,
}

TANK_COST = {
    "1000": 25000,
    "2000": 45000,
    "5000": 95000,
}

PLAN_DRAWING_COST = 25000
LAND_LEVELING_RATE_PER_SQFT = {
    "stable": 0.0,
    "needs_leveling": 35.0,
}
LAND_LABOR_MULTIPLIER = {
    "stable": 1.00,
    "needs_leveling": 1.06,
}

BUILD_PHASE_MONTHS = {
    "rcc_slab": "4 to 6 months",
    "gi_sheet": "3 to 5 months",
    "wood_tiles": "3 to 5 months",
}

BASE_LABOR_RATE_PER_SQFT = 285.0

LABOR_COMPLEXITY_MULTIPLIER = {
    "roofing": {
        "rcc_slab": 1.08,
        "gi_sheet": 1.00,
        "wood_tiles": 1.04,
    },
    "flooring": {
        "cement_finish": 1.00,
        "tiles": 1.05,
        "marble": 1.12,
        "granite": 1.14,
    },
    "quality": {
        0: 1.00,
        1: 1.06,
        2: 1.12,
    },
    "access": {
        "easy_vehicle": 1.00,
        "limited_vehicle": 1.04,
        "hard_access": 1.08,
    },
}

COST_WEIGHTS = {
    "Foundation and excavation": 0.12,
    "Walls and masonry": 0.14,
    "RCC beams and lintels": 0.10,
    "Roof structure": 0.12,
    "Plastering and PCC": 0.09,
    "Flooring": 0.08,
    "Electrical concealed works": 0.05,
    "Electrical final fittings": 0.05,
    "Plumbing concealed works": 0.05,
    "Plumbing final fittings": 0.05,
    "Painting and finishing": 0.08,
    "General overheads and misc": 0.07,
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


def build_cost_breakdown(
    core_cost,
    foundation,
    wall_type,
    roofing_type,
    flooring_type,
    quality,
    cement_brand_tier,
    steel_brand_tier,
    electrical_level,
    plumbing_level,
    electrical_brand_tier,
    plumbing_brand_tier,
):
    cement_factor = BRAND_MULTIPLIER.get(cement_brand_tier, 1.0)
    steel_factor = BRAND_MULTIPLIER.get(steel_brand_tier, 1.0)
    electrical_factor = BRAND_MULTIPLIER.get(electrical_brand_tier, 1.0)
    plumbing_factor = BRAND_MULTIPLIER.get(plumbing_brand_tier, 1.0)

    foundation_factor = 1.0 + (0.04 * foundation)
    quality_factor = {0: 1.0, 1: 1.04, 2: 1.08}.get(quality, 1.0)

    return {
        "Foundation and excavation": core_cost
        * COST_WEIGHTS["Foundation and excavation"]
        * foundation_factor
        * cement_factor,
        "Walls and masonry": core_cost
        * COST_WEIGHTS["Walls and masonry"]
        * WALL_MULTIPLIER.get(wall_type, 1.0)
        * cement_factor,
        "RCC beams and lintels": core_cost
        * COST_WEIGHTS["RCC beams and lintels"]
        * steel_factor
        * cement_factor,
        "Roof structure": core_cost
        * COST_WEIGHTS["Roof structure"]
        * ROOFING_MULTIPLIER.get(roofing_type, 1.0)
        * steel_factor,
        "Plastering and PCC": core_cost
        * COST_WEIGHTS["Plastering and PCC"]
        * quality_factor
        * cement_factor,
        "Flooring": core_cost
        * COST_WEIGHTS["Flooring"]
        * FLOORING_MULTIPLIER.get(flooring_type, 1.0),
        "Electrical concealed works": core_cost
        * COST_WEIGHTS["Electrical concealed works"]
        * ELECTRICAL_MULTIPLIER.get(electrical_level, 1.0)
        * electrical_factor,
        "Electrical final fittings": core_cost
        * COST_WEIGHTS["Electrical final fittings"]
        * ELECTRICAL_MULTIPLIER.get(electrical_level, 1.0)
        * electrical_factor,
        "Plumbing concealed works": core_cost
        * COST_WEIGHTS["Plumbing concealed works"]
        * PLUMBING_MULTIPLIER.get(plumbing_level, 1.0)
        * plumbing_factor,
        "Plumbing final fittings": core_cost
        * COST_WEIGHTS["Plumbing final fittings"]
        * PLUMBING_MULTIPLIER.get(plumbing_level, 1.0)
        * plumbing_factor,
        "Painting and finishing": core_cost
        * COST_WEIGHTS["Painting and finishing"]
        * quality_factor,
        "General overheads and misc": core_cost * COST_WEIGHTS["General overheads and misc"],
    }


def _parse_payload(request: HttpRequest) -> dict[str, Any]:
    if "application/json" in (request.content_type or ""):
        return json.loads(request.body.decode("utf-8") or "{}")
    return request.POST.dict()


def _to_float(payload: dict[str, Any], field: str, default: float) -> float:
    return float(payload.get(field, default))


def _to_int(payload: dict[str, Any], field: str, default: int) -> int:
    return int(payload.get(field, default))


@login_required
def estimator_page(request: HttpRequest):
    return render(request, "estimator/estimator.html")


@csrf_exempt
@require_POST
def predict_cost(request: HttpRequest):
    try:
        payload = _parse_payload(request)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"error": "Invalid JSON request body."}, status=400)

    try:
        area = max(_to_float(payload, "area", 0), 0.0)
        floors = max(_to_int(payload, "floors", 1), 1)
        foundation = _to_int(payload, "foundation", 0)
        quality = _to_int(payload, "quality", 0)
        land_condition = payload.get("land_condition", "stable")

        roofing_type = payload.get("roofing_type", "rcc_slab")
        flooring_type = payload.get("flooring_type", "tiles")
        wall_type = payload.get("wall_type", "cement_blocks")
        site_access = payload.get("site_access", "easy_vehicle")
        water_tank_size = payload.get("water_tank_size", "1000")
        electrical_level = payload.get("electrical_level", "standard")
        plumbing_level = payload.get("plumbing_level", "standard")

        cement_brand_tier = payload.get("cement_brand_tier", "midrange")
        steel_brand_tier = payload.get("steel_brand_tier", "midrange")
        electrical_brand_tier = payload.get("electrical_brand_tier", "midrange")
        plumbing_brand_tier = payload.get("plumbing_brand_tier", "midrange")

        bedroom_count = max(_to_int(payload, "bedroom_count", 2), 0)
        living_room_count = max(_to_int(payload, "living_room_count", 1), 0)
        guest_room_count = max(_to_int(payload, "guest_room_count", 1), 0)
        other_room_count = max(_to_int(payload, "other_room_count", 0), 0)
        windows_per_room = _to_int(payload, "windows_per_room", 2)
        woodwork_tier = payload.get("woodwork_tier", "standard")

        if area <= 0:
            return JsonResponse({"error": "Area must be greater than 0."}, status=400)

        room_count = bedroom_count + living_room_count + guest_room_count + other_room_count
        if room_count < 1:
            room_count = 1
        if windows_per_room not in (1, 2):
            windows_per_room = 2

        window_count = room_count * windows_per_room
        door_count = (room_count * 2) + 1

        land_condition_feature = 1 if land_condition == "needs_leveling" else 0
        features = pd.DataFrame(
            [[area, floors, foundation, quality, land_condition_feature]],
            columns=["area", "floors", "foundation_type", "quality", "land_condition"],
        )
        base_prediction = float(model.predict(features)[0])

        stage_costs = build_cost_breakdown(
            core_cost=base_prediction,
            foundation=foundation,
            wall_type=wall_type,
            roofing_type=roofing_type,
            flooring_type=flooring_type,
            quality=quality,
            cement_brand_tier=cement_brand_tier,
            steel_brand_tier=steel_brand_tier,
            electrical_level=electrical_level,
            plumbing_level=plumbing_level,
            electrical_brand_tier=electrical_brand_tier,
            plumbing_brand_tier=plumbing_brand_tier,
        )

        wood_works_cost = (
            window_count * WOOD_WINDOW_COST.get(woodwork_tier, WOOD_WINDOW_COST["standard"])
            + door_count * WOOD_DOOR_COST.get(woodwork_tier, WOOD_DOOR_COST["standard"])
        )
        water_tank_cost = TANK_COST.get(water_tank_size, 25000)
        land_leveling_cost = area * LAND_LEVELING_RATE_PER_SQFT.get(land_condition, 0.0)

        pre_access_material_cost = (
            sum(stage_costs.values())
            + wood_works_cost
            + water_tank_cost
            + PLAN_DRAWING_COST
            + land_leveling_cost
        )
        access_multiplier = REACHABILITY_MULTIPLIER.get(site_access, 1.0)
        transport_and_access_cost = pre_access_material_cost * (access_multiplier - 1.0)

        built_up_area = area * floors
        labor_rate = BASE_LABOR_RATE_PER_SQFT
        labor_rate *= LABOR_COMPLEXITY_MULTIPLIER["roofing"].get(roofing_type, 1.0)
        labor_rate *= LABOR_COMPLEXITY_MULTIPLIER["flooring"].get(flooring_type, 1.0)
        labor_rate *= LABOR_COMPLEXITY_MULTIPLIER["quality"].get(quality, 1.0)
        labor_rate *= LABOR_COMPLEXITY_MULTIPLIER["access"].get(site_access, 1.0)
        labor_rate *= LAND_LABOR_MULTIPLIER.get(land_condition, 1.0)
        labor_cost = built_up_area * labor_rate

        cost_before_labor = pre_access_material_cost + transport_and_access_cost
        total_with_labor = cost_before_labor + labor_cost

        breakdown_items = [{"name": name, "value": round(value, 2)} for name, value in stage_costs.items()]
        breakdown_items.append({"name": "Wood works (doors + windows)", "value": round(wood_works_cost, 2)})
        breakdown_items.append({"name": "Water tank", "value": round(water_tank_cost, 2)})
        breakdown_items.append({"name": "Plan drawing (approx)", "value": round(PLAN_DRAWING_COST, 2)})
        breakdown_items.append({"name": "Land leveling", "value": round(land_leveling_cost, 2)})
        breakdown_items.append({"name": "Transport and site access", "value": round(transport_and_access_cost, 2)})
        breakdown_items.append({"name": "Labor", "value": round(labor_cost, 2)})

        response = {
            "predicted_cost": round(total_with_labor, 2),
            "base_cost": round(base_prediction, 2),
            "cost_before_labor": round(cost_before_labor, 2),
            "plan_drawing_cost": round(PLAN_DRAWING_COST, 2),
            "land_leveling_cost": round(land_leveling_cost, 2),
            "labor_cost": round(labor_cost, 2),
            "labor_rate": round(labor_rate, 2),
            "built_up_area": round(built_up_area, 2),
            "timeline": BUILD_PHASE_MONTHS.get(roofing_type, "4 to 6 months"),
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
        return JsonResponse(response)
    except (TypeError, ValueError):
        return JsonResponse({"error": "Invalid input. Please enter valid values."}, status=400)


def health_check(_: HttpRequest):
    return JsonResponse({"status": "ok", "model_ready": bool(model)})



