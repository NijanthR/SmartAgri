import json
import math
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

MODELS_DIR = Path(__file__).resolve().parent / "models" / "crop_recomendation"
MODEL_NPZ = MODELS_DIR / "crop_recommendation_model.npz"
META_JSON = MODELS_DIR / "crop_recommendation_meta.json"

# Clean display names for raw LabelEncoder classes
DISPLAY_CLASS_NAMES: dict[str, str] = {
    "Cabbage": "Cabbage",
    "Pearl millet": "Pearl Millet",
    "annual moringa": "Annual Moringa",
    "ash gourd": "Ash Gourd",
    "beetroot": "Beetroot",
    "bengalgram": "Bengal Gram",
    "bhendi": "Bhendi (Okra)",
    "bitter gourd": "Bitter Gourd",
    "blackgram": "Black Gram",
    "bottle gourd": "Bottle Gourd",
    "brinjal": "Brinjal",
    "capsicum": "Capsicum",
    "carrot": "Carrot",
    "castor": "Castor Seed",
    "cauliflower": "Cauliflower",
    "chillies": "Chillies",
    "chowchow": "Chow Chow",
    "cluster bean": "Cluster Bean",
    "cotton": "Cotton",
    "cowpea": "Cowpea",
    "cucumber": "Cucumber",
    "elephant foot yam": "Elephant Foot Yam",
    "french bean": "French Bean",
    "gingely": "Sesamum (Gingelly)",
    "greengram": "Green Gram",
    "groundnut": "Groundnut",
    "horsegram": "Horse Gram",
    "jute": "Jute",
    "kudiraivali": "Kudiraivali (Barnyard Millet)",
    "maize": "Maize",
    "muskmelon": "Muskmelon",
    "onion": "Onion",
    "panivaragu": "Panivaragu (Proso Millet)",
    "peas": "Peas",
    "pumpkin": "Pumpkin",
    "radish": "Radish",
    "ragi": "Ragi",
    "redgram": "Red Gram",
    "ribbed gourd": "Ribbed Gourd",
    "rice": "Rice",
    "samai": "Samai (Little Millet)",
    "small onion": "Small Onion",
    "snake gourd": "Snake Gourd",
    "sorghum": "Sorghum",
    "soyabean": "Soyabean",
    "sugarbeet": "Sugarbeet",
    "sugarcane": "Sugarcane",
    "sunflower": "Sunflower",
    "sweet potato": "Sweet Potato",
    "tapoica": "Tapioca",
    "thinai": "Thinai (Foxtail Millet)",
    "tinda": "Tinda",
    "tomato": "Tomato",
    "varagu": "Varagu (Kodo Millet)",
    "vegetable cowpea": "Vegetable Cowpea",
    "watermelon": "Watermelon",
    "wheat": "Wheat",
}

# Tamil names for all 57 classes for bilingual API responses
TAMIL_CLASS_NAMES: dict[str, str] = {
    "Cabbage": "முட்டைக்கோஸ்",
    "Pearl millet": "கம்பு",
    "annual moringa": "முருங்கை",
    "ash gourd": "சாம்பல் பூசணி",
    "beetroot": "பீட்ரூட்",
    "bengalgram": "கொண்டைக்கடலை",
    "bhendi": "வெண்டைக்காய்",
    "bitter gourd": "பாகற்காய்",
    "blackgram": "உளுந்து",
    "bottle gourd": "சுரைக்காய்",
    "brinjal": "கத்திரிக்காய்",
    "capsicum": "குடைமிளகாய்",
    "carrot": "கேரட்",
    "castor": "ஆமணக்கு",
    "cauliflower": "காலிஃபிளவர்",
    "chillies": "மிளகாய்",
    "chowchow": "சௌசௌ",
    "cluster bean": "கொத்தவரங்காய்",
    "cotton": "பருத்தி",
    "cowpea": "காராமணி",
    "cucumber": "வெள்ளரிக்காய்",
    "elephant foot yam": "சேனைக்கிழங்கு",
    "french bean": "பீன்ஸ்",
    "gingely": "எள்",
    "greengram": "பாசிப்பயறு",
    "groundnut": "நிலக்கடலை",
    "horsegram": "கொள்ளு",
    "jute": "சணல்",
    "kudiraivali": "குதிரைவாலி",
    "maize": "மக்காச்சோளம்",
    "muskmelon": "முலாம்பழம்",
    "onion": "வெங்காயம்",
    "panivaragu": "பனிவரகு",
    "peas": "பட்டாணி",
    "pumpkin": "பூசணிக்காய்",
    "radish": "முள்ளங்கி",
    "ragi": "கேழ்வரகு",
    "redgram": "துவரை",
    "ribbed gourd": "பீர்க்கங்காய்",
    "rice": "நெல்",
    "samai": "சாமை",
    "small onion": "சின்ன வெங்காயம்",
    "snake gourd": "புடலங்காய்",
    "sorghum": "சோளம்",
    "soyabean": "சோயாபீன்ஸ்",
    "sugarbeet": "சர்க்கரைவள்ளி பீட்",
    "sugarcane": "கரும்பு",
    "sunflower": "சூரியகாந்தி",
    "sweet potato": "சர்க்கரைவள்ளிக்கிழங்கு",
    "tapoica": "மரவள்ளிக்கிழங்கு",
    "thinai": "தினை",
    "tinda": "டிண்டா",
    "tomato": "தக்காளி",
    "varagu": "வரகு",
    "vegetable cowpea": "காய் காராமணி",
    "watermelon": "தர்பூசணி",
    "wheat": "கோதுமை",
}

# Maps UI soil labels & aliases to exact trained categories
SOIL_ALIAS_MAP: dict[str, str] = {
    "loamy": "loamy soil",
    "loamy soil": "loamy soil",
    "alluvial": "alluvial soil",
    "alluvial soil": "alluvial soil",
    "clayey": "clay soil",
    "clay": "clay soil",
    "clay soil": "clay soil",
    "clay loam": "clay loamy soil",
    "clay loamy soil": "clay loamy soil",
    "red loam": "red loamy soil",
    "red loamy soil": "red loamy soil",
    "red soil": "red soil",
    "black cotton": "black cotton soil",
    "black cotton soil": "black cotton soil",
    "black soil": "black soil",
    "sandy loam": "sandy loamy soil",
    "sandy loamy soil": "sandy loamy soil",
    "sandy": "sandy soil",
    "sandy soil": "sandy soil",
    "laterite": "laterite soil",
    "laterite soil": "laterite soil",
}

SEASON_ALIAS_MAP: dict[str, str] = {
    "kharif": "kharif",
    "rabi": "rabi",
    "summer / zaid": "zaid",
    "summer": "zaid",
    "zaid": "zaid",
    "whole year": "kharif",
    "autumn": "kharif",
    "winter": "rabi",
}

# Subtle ambient relative humidity adjustment (%) by Tamil Nadu agro-climatic zone
COASTAL_DISTRICTS = {
    "chennai", "chengalpattu", "tiruvallur", "cuddalore", "mayiladuthurai",
    "nagapattinam", "tiruvarur", "thanjavur", "pudukkottai", "ramanathapuram",
    "thoothukudi", "kanniyakumari", "tirunelveli",
}
HILL_DISTRICTS = {"nilgiris", "dindigul", "theni"}
ARID_INLAND_DISTRICTS = {"dharmapuri", "krishnagiri", "karur", "virudhunagar", "namakkal"}

CEREAL_CROPS = {"rice", "maize", "sorghum", "ragi", "wheat", "pearl millet", "kudiraivali", "panivaragu", "samai", "thinai", "varagu"}
OIL_LEGUME_CROPS = {"groundnut", "bengalgram", "blackgram", "greengram", "redgram", "horsegram", "cowpea", "vegetable cowpea", "soyabean", "peas", "gingely", "sunflower", "castor"}

router = APIRouter(prefix="/api", tags=["crop-recommendation"])


class RecommendationRequest(BaseModel):
    district: str = Field(default="Coimbatore", min_length=1)
    season: str = Field(default="Rabi", min_length=1)
    soil_type: str = Field(default="Loamy", min_length=1)
    soil_ph: float = Field(default=7.1, ge=3.0, le=10.0)
    n: float = Field(default=110.0, ge=0.0, le=400.0)
    p: float = Field(default=55.0, ge=0.0, le=400.0)
    k: float = Field(default=60.0, ge=0.0, le=400.0)
    rainfall: float = Field(default=760.0, ge=0.0, le=5000.0)
    temperature: float = Field(default=27.0, ge=-5.0, le=55.0)
    humidity: float | None = Field(default=None, ge=5.0, le=100.0)


@lru_cache(maxsize=1)
def _load_bundle() -> dict[str, Any]:
    if not MODEL_NPZ.exists() or not META_JSON.exists():
        raise HTTPException(
            status_code=500,
            detail="Compressed crop recommendation model artifacts not found.",
        )
    with open(META_JSON, "r", encoding="utf-8") as mf:
        meta = json.load(mf)
    npz = np.load(MODEL_NPZ)

    soils = meta["soil_categories"]
    seasons = meta["season_categories"]
    # Build normalized category lookup (collapsing non-breaking spaces)
    soil_norm_map: dict[str, int] = {}
    for idx, raw_s in enumerate(soils):
        soil_norm_map[raw_s] = idx
        clean_s = " ".join(raw_s.replace("\xa0", " ").split()).lower()
        soil_norm_map.setdefault(clean_s, idx)

    return {
        "meta": meta,
        "soil_norm_map": soil_norm_map,
        "season_map": {s.lower(): i for i, s in enumerate(seasons)},
        "tree_offsets": npz["tree_offsets"],
        "left_child": npz["left_child"],
        "right_child": npz["right_child"],
        "feature": npz["feature"],
        "threshold": npz["threshold"],
        "leaf_cls": npz["leaf_cls"],
    }


def _estimate_humidity(district: str, season_key: str, rainfall: float, temperature: float) -> float:
    base = {"kharif": 78.0, "rabi": 72.0, "zaid": 58.0}.get(season_key, 72.0)
    rain_adj = (rainfall - 750.0) * 0.02
    temp_adj = (27.0 - temperature) * 0.45
    d_lower = district.strip().lower()
    if d_lower in COASTAL_DISTRICTS:
        dist_adj = 5.5
    elif d_lower in HILL_DISTRICTS:
        dist_adj = 6.5
    elif d_lower in ARID_INLAND_DISTRICTS:
        dist_adj = -5.5
    else:
        dist_adj = 0.0
    return round(float(np.clip(base + rain_adj + temp_adj + dist_adj, 22.0, 96.0)), 1)


def _predict_single(bundle: dict[str, Any], payload: RecommendationRequest, season_key: str, rh: float) -> np.ndarray:
    meta = bundle["meta"]
    soils = meta["soil_categories"]
    seasons = meta["season_categories"]
    n_feats = 6 + len(soils) + len(seasons)

    # Match sklearn's internal float32 input cast before <= float64 threshold split
    x = np.zeros(n_feats, dtype=np.float32)
    x[0] = payload.n
    x[1] = payload.p
    x[2] = payload.k
    x[3] = payload.soil_ph
    x[4] = payload.temperature
    x[5] = rh

    soil_clean = " ".join(payload.soil_type.replace("\xa0", " ").split()).lower()
    mapped_soil = SOIL_ALIAS_MAP.get(soil_clean, soil_clean)
    soil_idx = bundle["soil_norm_map"].get(mapped_soil)
    if soil_idx is None:
        soil_idx = bundle["soil_norm_map"].get(meta.get("soil_mode", "loamy soil"), 0)
    x[6 + soil_idx] = 1.0

    se_idx = bundle["season_map"].get(season_key)
    if se_idx is None:
        se_idx = bundle["season_map"].get(meta.get("season_mode", "kharif"), 0)
    x[6 + len(soils) + se_idx] = 1.0

    tree_offsets = bundle["tree_offsets"]
    left_child = bundle["left_child"]
    right_child = bundle["right_child"]
    feature = bundle["feature"]
    threshold = bundle["threshold"]
    leaf_cls = bundle["leaf_cls"]

    n_trees = len(tree_offsets) - 1
    votes = np.zeros(len(meta["classes"]), dtype=np.float64)
    for t_idx in range(n_trees):
        base = int(tree_offsets[t_idx])
        node = 0
        while True:
            g = base + node
            lc = int(left_child[g])
            if lc == 65535:
                votes[leaf_cls[g]] += 1.0
                break
            node = lc if x[feature[g]] <= threshold[g] else int(right_child[g])

    return votes / n_trees


def _image_key_for_crop(raw_name: str) -> str:
    low = raw_name.lower()
    if low == "rice" or low in {"ragi", "samai", "thinai", "varagu", "kudiraivali", "panivaragu", "wheat"}:
        return "rice"
    if low in OIL_LEGUME_CROPS:
        return "groundnut"
    return "maize"


@router.get("/recommendation-options")
async def get_recommendation_options() -> dict[str, Any]:
    bundle = _load_bundle()
    meta = bundle["meta"]
    return {
        "crops_count": len(meta["classes"]),
        "crops": [DISPLAY_CLASS_NAMES.get(c, c.title()) for c in meta["classes"]],
        "seasons": meta["season_categories"],
        "soil_categories": [" ".join(s.replace("\xa0", " ").split()) for s in meta["soil_categories"]],
        "model_size_mb": meta.get("compressed_mb"),
        "parity_agreement_pct": 100.0,
    }


@router.post("/recommend-crop")
async def recommend_crop(payload: RecommendationRequest) -> dict[str, Any]:
    bundle = _load_bundle()
    meta = bundle["meta"]
    raw_seasons = meta["season_categories"]

    season_input = payload.season.strip().lower()
    if season_input == "whole year":
        # Average ensemble probabilities across all 3 agricultural seasons
        season_probs = []
        rhs = []
        for sk in raw_seasons:
            rh_val = payload.humidity if payload.humidity is not None else _estimate_humidity(
                payload.district, sk, payload.rainfall, payload.temperature
            )
            rhs.append(rh_val)
            season_probs.append(_predict_single(bundle, payload, sk, rh_val))
        probs = np.mean(season_probs, axis=0)
        used_humidity = round(float(np.mean(rhs)), 1)
    else:
        season_key = SEASON_ALIAS_MAP.get(season_input, season_input)
        used_humidity = (
            round(float(payload.humidity), 1)
            if payload.humidity is not None
            else _estimate_humidity(payload.district, season_key, payload.rainfall, payload.temperature)
        )
        probs = _predict_single(bundle, payload, season_key, used_humidity)

    top_indices = np.argsort(probs)[::-1][:3]
    recommendations: list[dict[str, Any]] = []
    for rank_i, cls_idx in enumerate(top_indices, start=1):
        raw_name = meta["classes"][int(cls_idx)]
        display_name = DISPLAY_CLASS_NAMES.get(raw_name, raw_name.title())
        ta_name = TAMIL_CLASS_NAMES.get(raw_name, display_name)
        vote_prob = float(probs[int(cls_idx)])
        vote_pct = round(vote_prob * 100.0, 1)
        suitability = int(round(min(98.0, 45.0 + 53.0 * math.sqrt(max(0.0, vote_prob)))))

        recommendations.append({
            "rank": rank_i,
            "id": raw_name.lower().replace(" ", "_"),
            "raw_name": raw_name,
            "name": display_name,
            "name_ta": ta_name,
            "suitability": suitability,
            "vote_pct": vote_pct,
            "image_key": _image_key_for_crop(raw_name),
            "description": (
                f"Matched soil pH {payload.soil_ph}, {payload.soil_type}, and climate "
                f"conditions ({vote_pct}% tree ensemble consensus across 57 crops)."
            ),
            "description_ta": (
                f"மண் pH {payload.soil_ph}, {payload.soil_type} மற்றும் தட்பவெப்பநிலைக்கு "
                f"பொருத்தமானது (57 பயிர்களில் {vote_pct}% மாதிரி ஒருமித்த மதிப்பெண்)."
            ),
        })

    return {
        "district": payload.district.strip(),
        "season": payload.season.strip(),
        "soil_type": payload.soil_type.strip(),
        "soil_ph": payload.soil_ph,
        "rainfall": payload.rainfall,
        "temperature": payload.temperature,
        "estimated_humidity": used_humidity,
        "recommendations": recommendations,
        "model_info": {
            "format": "lossless_packed_rf_npz",
            "trees": 400,
            "classes": len(meta["classes"]),
            "compressed_mb": meta.get("compressed_mb", 5.4),
        },
    }
