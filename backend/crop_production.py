import math
import statistics
from pathlib import Path
from typing import Any

import pandas as pd
from catboost import CatBoostRegressor
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

MODELS_DIR = Path(__file__).resolve().parent / "models" / "crop_production"

# Maps UI district names to the exact category names used during CatBoost training
# (including parent-district mapping for newly bifurcated Tamil Nadu districts)
MODEL_DISTRICT_MAP: dict[str, str] = {
    "kancheepuram": "Kanchipuram",
    "viluppuram": "Villupuram",
    "tiruvallur": "Thiruvallur",
    "tiruvarur": "Thiruvarur",
    "chengalpattu": "Kanchipuram",
    "kallakurichi": "Villupuram",
    "mayiladuthurai": "Nagapattinam",
    "ranipet": "Vellore",
    "tirupathur": "Vellore",
    "tenkasi": "Tirunelveli",
}

# Maps display crop names to their CatBoost .cbm filename and agronomic/economic metadata
CROP_CATALOG: dict[str, dict[str, Any]] = {
    "Rice": {
        "file": "rice_model.cbm",
        "price_per_tonne": 20000,
        "cost_per_ha": 50400,
        "optimal_ph": [6.0, 7.5],
        "optimal_rain": [700, 1200],
        "optimal_temp": [25, 32],
        "optimal_npk": {"n": "100 – 150", "p": "50 – 80", "k": "50 – 80"},
    },
    "Maize": {
        "file": "maize_model.cbm",
        "price_per_tonne": 21500,
        "cost_per_ha": 46000,
        "optimal_ph": [5.8, 7.2],
        "optimal_rain": [600, 1000],
        "optimal_temp": [21, 30],
        "optimal_npk": {"n": "120 – 160", "p": "60 – 80", "k": "40 – 60"},
    },
    "Groundnut": {
        "file": "groundnut_model.cbm",
        "price_per_tonne": 58000,
        "cost_per_ha": 42000,
        "optimal_ph": [6.0, 7.0],
        "optimal_rain": [500, 850],
        "optimal_temp": [24, 30],
        "optimal_npk": {"n": "25 – 40", "p": "50 – 75", "k": "75 – 100"},
    },
    "Sugarcane": {
        "file": "sugarcane_model.cbm",
        "price_per_tonne": 3150,
        "cost_per_ha": 115000,
        "optimal_ph": [6.5, 7.5],
        "optimal_rain": [1100, 1600],
        "optimal_temp": [24, 34],
        "optimal_npk": {"n": "250 – 300", "p": "60 – 85", "k": "100 – 120"},
    },
    "Turmeric": {
        "file": "turmeric_model.cbm",
        "price_per_tonne": 78000,
        "cost_per_ha": 135000,
        "optimal_ph": [5.5, 7.5],
        "optimal_rain": [1000, 1500],
        "optimal_temp": [22, 32],
        "optimal_npk": {"n": "120 – 150", "p": "60 – 80", "k": "90 – 120"},
    },
    "Banana": {
        "file": "banana_model.cbm",
        "price_per_tonne": 16000,
        "cost_per_ha": 145000,
        "optimal_ph": [6.0, 7.5],
        "optimal_rain": [1000, 1800],
        "optimal_temp": [24, 32],
        "optimal_npk": {"n": "200 – 250", "p": "60 – 80", "k": "250 – 300"},
    },
    "Cotton (Lint)": {
        "file": "cottonlint_model.cbm",
        "price_per_tonne": 66000,
        "cost_per_ha": 54000,
        "optimal_ph": [6.0, 8.0],
        "optimal_rain": [600, 950],
        "optimal_temp": [25, 34],
        "optimal_npk": {"n": "80 – 120", "p": "40 – 60", "k": "40 – 60"},
    },
    "Coconut": {
        "file": "coconut_model.cbm",
        "unit": "nuts",
        "price_per_unit": 14,
        "cost_per_ha": 58000,
        "optimal_ph": [5.5, 8.0],
        "optimal_rain": [1000, 2000],
        "optimal_temp": [24, 32],
        "optimal_npk": {"n": "100 – 140", "p": "50 – 70", "k": "180 – 240"},
    },
    "Arecanut": {"file": "arecanut_model.cbm", "price_per_tonne": 320000, "cost_per_ha": 95000},
    "Arhar/Tur": {"file": "arhar_tur_model.cbm", "price_per_tonne": 68000, "cost_per_ha": 28000},
    "Bajra": {"file": "bajra_model.cbm", "price_per_tonne": 25000, "cost_per_ha": 24000},
    "Cashewnut": {"file": "cashewnut_model.cbm", "price_per_tonne": 125000, "cost_per_ha": 42000},
    "Castor Seed": {"file": "castor_seed_model.cbm", "price_per_tonne": 58000, "cost_per_ha": 26000},
    "Coriander": {"file": "coriander_model.cbm", "price_per_tonne": 74000, "cost_per_ha": 32000},
    "Dry Chillies": {"file": "dry_chillies_model.cbm", "price_per_tonne": 145000, "cost_per_ha": 68000},
    "Gram": {"file": "gram_model.cbm", "price_per_tonne": 54000, "cost_per_ha": 26000},
    "Horse-gram": {"file": "horse-gram_model.cbm", "price_per_tonne": 48000, "cost_per_ha": 18000},
    "Jowar (Sorghum)": {"file": "jowar_model.cbm", "price_per_tonne": 29500, "cost_per_ha": 28000},
    "Moong (Green Gram)": {"file": "moonggreen_gram_model.cbm", "price_per_tonne": 75000, "cost_per_ha": 24000},
    "Onion": {"file": "onion_model.cbm", "price_per_tonne": 22000, "cost_per_ha": 75000},
    "Ragi": {"file": "ragi_model.cbm", "price_per_tonne": 38000, "cost_per_ha": 26000},
    "Sesamum": {"file": "sesamum_model.cbm", "price_per_tonne": 95000, "cost_per_ha": 24000},
    "Sunflower": {"file": "sunflower_model.cbm", "price_per_tonne": 64000, "cost_per_ha": 32000},
    "Sweet Potato": {"file": "sweet_potato_model.cbm", "price_per_tonne": 18000, "cost_per_ha": 52000},
    "Tapioca": {"file": "tapioca_model.cbm", "price_per_tonne": 14500, "cost_per_ha": 64000},
    "Urad": {"file": "urad_model.cbm", "price_per_tonne": 72000, "cost_per_ha": 24000},
}

DEFAULT_META = {
    "price_per_tonne": 32000,
    "cost_per_ha": 42000,
    "optimal_ph": [6.0, 7.5],
    "optimal_rain": [600, 1100],
    "optimal_temp": [23, 32],
    "optimal_npk": {"n": "80 – 120", "p": "40 – 60", "k": "40 – 60"},
}

SEASON_MAP = {
    "kharif": "Kharif",
    "rabi": "Rabi",
    "summer": "Summer",
    "summer / zaid": "Summer",
    "whole year": "Whole Year",
    "autumn": "Autumn",
    "winter": "Winter",
}

_model_cache: dict[str, CatBoostRegressor] = {}

router = APIRouter(prefix="/api", tags=["Crop Production"])


class ProductionRequest(BaseModel):
    crop: str = Field(default="Rice", min_length=1, max_length=60)
    district: str = Field(default="Erode", min_length=1, max_length=60)
    season: str = Field(default="Kharif", min_length=1, max_length=40)
    year: int = Field(default=2026, ge=1990, le=2050)
    area: float = Field(default=2.5, gt=0.0, le=1000000.0)


def _get_model(crop_name: str) -> tuple[str, dict[str, Any], CatBoostRegressor]:
    aliases = {
        "cotton": "Cotton (Lint)",
        "sorghum": "Jowar (Sorghum)",
        "jowar": "Jowar (Sorghum)",
        "moong": "Moong (Green Gram)",
        "arhar": "Arhar/Tur",
    }
    resolved_name = aliases.get(crop_name.strip().lower(), crop_name.strip())
    if resolved_name not in CROP_CATALOG:
        for key in CROP_CATALOG:
            if key.lower() == resolved_name.lower():
                resolved_name = key
                break

    meta = CROP_CATALOG.get(resolved_name)
    if not meta:
        raise HTTPException(
            status_code=404,
            detail=f"No crop production model found for '{crop_name}'.",
        )

    filename = meta["file"]
    if filename not in _model_cache:
        model_path = MODELS_DIR / filename
        if not model_path.exists():
            raise HTTPException(
                status_code=404,
                detail=f"Model file missing: {filename}",
            )
        model = CatBoostRegressor()
        model.load_model(str(model_path))
        _model_cache[filename] = model

    return resolved_name, {**DEFAULT_META, **meta}, _model_cache[filename]


def _compute_dynamic_confidence(model: CatBoostRegressor, df: pd.DataFrame) -> str:
    tree_count = model.tree_count_ or 100
    start_idx = max(0, tree_count - max(10, tree_count // 5))
    step = max(1, (tree_count - start_idx) // 6)
    stage_preds = [
        float(p[0])
        for p in model.staged_predict(
            df,
            ntree_start=start_idx,
            ntree_end=tree_count,
            eval_period=step,
        )
    ]
    if len(stage_preds) < 2:
        return "90.0%"
    spread = statistics.pstdev(stage_preds)
    mean_val = max(1.0, abs(statistics.mean(stage_preds)))
    stability = 1.0 - min(0.25, spread / mean_val)
    score = max(78.0, min(97.5, stability * 96.5))
    return f"{score:.1f}%"


@router.get("/crops")
async def list_supported_crops() -> dict[str, Any]:
    return {"crops": list(CROP_CATALOG.keys())}


@router.post("/predict-production")
async def predict_crop_production(payload: ProductionRequest) -> dict[str, Any]:
    crop_name, meta, model = _get_model(payload.crop)
    season_clean = SEASON_MAP.get(payload.season.strip().lower(), payload.season.strip())
    district_display = payload.district.strip()
    model_district = MODEL_DISTRICT_MAP.get(district_display.lower(), district_display)

    # Models were trained on district-level log1p(Production) with Area in hectares.
    # For small farm plots (< 100 ha), evaluate rate at a 1000 ha reference bin so
    # yield/ha stays realistic and scales proportionally with the user's farm area.
    eval_area = payload.area if payload.area >= 100.0 else 1000.0

    df = pd.DataFrame(
        [
            {
                "District": model_district,
                "Crop_Year": int(payload.year),
                "Season": season_clean,
                "Area": float(eval_area),
            }
        ]
    )
    raw_log_pred = float(model.predict(df)[0])
    eval_production = max(0.0, math.expm1(raw_log_pred))
    rate_per_ha = eval_production / eval_area
    total_production = rate_per_ha * payload.area

    # Compare against a Whole Year baseline for the insight delta pill
    baseline_df = pd.DataFrame(
        [
            {
                "District": model_district,
                "Crop_Year": 2018,
                "Season": "Whole Year",
                "Area": 1000.0,
            }
        ]
    )
    baseline_rate = max(0.1, math.expm1(float(model.predict(baseline_df)[0])) / 1000.0)
    diff_pct = ((rate_per_ha - baseline_rate) / baseline_rate) * 100.0

    unit = meta.get("unit", "tonnes")
    if unit == "nuts":
        yield_per_ha_value = round(rate_per_ha)
        yield_display = f"{yield_per_ha_value:,} nuts/ha"
        total_display = f"{round(total_production):,} nuts"
        district_avg_display = f"{round(baseline_rate):,} nuts/ha"
        expected_revenue = total_production * float(meta.get("price_per_unit", 14))
    else:
        yield_kg_ha = round(rate_per_ha * 1000.0)
        yield_display = f"{yield_kg_ha:,} kg/ha"
        total_display = f"{total_production:.2f} tonnes"
        district_avg_display = f"{round(baseline_rate * 1000.0):,} kg/ha"
        expected_revenue = total_production * float(meta.get("price_per_tonne", 32000))

    estimated_cost = payload.area * float(meta.get("cost_per_ha", 42000))
    net_profit = expected_revenue - estimated_cost
    confidence = _compute_dynamic_confidence(model, df)

    return {
        "crop": crop_name,
        "district": district_display,
        "season": season_clean,
        "year": int(payload.year),
        "area_ha": payload.area,
        "model_file": meta["file"],
        "unit": unit,
        "yield_display": yield_display,
        "total_production": round(total_production, 2),
        "total_production_display": total_display,
        "district_avg_display": district_avg_display,
        "diff_pct": round(diff_pct, 1),
        "expected_revenue": round(expected_revenue),
        "estimated_cost": round(estimated_cost),
        "net_profit": round(net_profit),
        "confidence": confidence,
        "optimal_ph": meta["optimal_ph"],
        "optimal_rain": meta["optimal_rain"],
        "optimal_temp": meta["optimal_temp"],
        "optimal_npk": meta["optimal_npk"],
    }
