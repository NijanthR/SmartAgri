import io
import json
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
import onnxruntime as ort
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from PIL import Image, ImageOps

MODELS_DIR = Path(__file__).resolve().parent / "models" / "disease_prediction"
LABELS_JSON = MODELS_DIR / "disease_labels.json"

MODEL_SPECS: dict[str, dict[str, Any]] = {
    "crop_disease": {
        "file": "crop_disease_efficientnet.onnx",
        "label_key": "crop_disease_45",
        "num_classes": 45,
        "display_name": "Crop Disease EfficientNetB0 (45 classes)",
    },
    "plantvillage": {
        "file": "plantvillage_best.onnx",
        "label_key": "plantvillage_38",
        "num_classes": 38,
        "display_name": "PlantVillage EfficientNetB0 (38 classes)",
    },
}

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
router = APIRouter(prefix="/api", tags=["disease-prediction"])


def _load_labels() -> dict[str, list[str]]:
    if not LABELS_JSON.exists():
        return {"plantvillage_38": [], "crop_disease_45": []}
    with open(LABELS_JSON, "r", encoding="utf-8") as f:
        return json.load(f)


@lru_cache(maxsize=2)
def _get_session(model_key: str) -> tuple[ort.InferenceSession, str, str]:
    spec = MODEL_SPECS.get(model_key)
    if not spec:
        raise HTTPException(status_code=400, detail=f"Unknown disease model '{model_key}'.")
    onnx_path = MODELS_DIR / spec["file"]
    if not onnx_path.exists():
        raise HTTPException(status_code=404, detail=f"ONNX model file missing: {spec['file']}")

    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    opts.inter_op_num_threads = 1
    session = ort.InferenceSession(str(onnx_path), sess_options=opts, providers=["CPUExecutionProvider"])
    inp_name = session.get_inputs()[0].name
    out_name = session.get_outputs()[0].name
    return session, inp_name, out_name


def _preprocess_image(raw_bytes: bytes) -> np.ndarray:
    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img = ImageOps.exif_transpose(img).convert("RGB")
            img = img.resize((224, 224), Image.Resampling.BILINEAR)
            arr = np.asarray(img, dtype=np.float32)
            # Model internal Rescaling/Normalization expects [0..255] float32 RGB NHWC
            return np.expand_dims(arr, axis=0)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {exc}") from exc


import re

CROP_DISPLAY_ALIAS: dict[str, str] = {
    "ground": "Groundnut",
    "chili": "Chilli",
    "chilli": "Chilli",
    "soyabean": "Soyabean",
    "corn (maize)": "Maize",
    "corn": "Maize",
}

CROP_TA_MAP: dict[str, str] = {
    "Apple": "ஆப்பிள்",
    "Blueberry": "ப்ளூபெர்ரி",
    "Cashew": "முந்திரி",
    "Cassava": "மரவள்ளி",
    "Cherry": "செர்ரி",
    "Chilli": "மிளகாய்",
    "Citrus": "எலுமிச்சை / சிட்ரஸ்",
    "Corn (maize)": "மக்காச்சோளம்",
    "Cotton": "பருத்தி",
    "Grape": "திராட்சை",
    "Groundnut": "நிலக்கடலை",
    "Maize": "மக்காச்சோளம்",
    "Orange": "ஆரஞ்சு",
    "Papaya": "பப்பாளி",
    "Peach": "பீச்",
    "Pepper (Bell)": "குடைமிளகாய்",
    "Potato": "உருளைக்கிழங்கு",
    "Raspberry": "ராஸ்பெர்ரி",
    "Rice": "நெல்",
    "Soyabean": "சோயாபீன்ஸ்",
    "Soybean": "சோயாபீன்ஸ்",
    "Squash": "பூசணி",
    "Strawberry": "ஸ்ட்ராபெர்ரி",
    "Sugarcane": "கரும்பு",
    "Tomato": "தக்காளி",
    "Wheat": "கோதுமை",
}


def _clean_crop(raw: str) -> str:
    c = raw.replace(",_bell", " (Bell)").replace("_(including_sour)", "").replace("_", " ").strip()
    return CROP_DISPLAY_ALIAS.get(c.lower(), c[:1].upper() + c[1:] if c else "Crop")


def _clean_disease(raw: str) -> str:
    # Insert space in CamelCase tokens like BacterialSpot / RingSpot
    s = re.sub(r"([a-z])([A-Z])", r"\1 \2", raw.replace("_", " "))
    return " ".join(word[:1].upper() + word[1:] for word in s.split())


def _parse_label(raw_label: str) -> tuple[str, str, bool]:
    trimmed = raw_label.strip()
    if "___" in trimmed:
        crop_raw, dis_raw = trimmed.split("___", 1)
    elif trimmed.lower().startswith("healthy_"):
        crop_raw = trimmed.split("_", 1)[1]
        dis_raw = "Healthy"
    elif trimmed.lower().endswith("_tomato"):
        dis_raw, crop_raw = trimmed.rsplit("_", 1)
    else:
        parts = trimmed.split(None, 1)
        crop_raw = parts[0]
        dis_raw = parts[1] if len(parts) > 1 else "Healthy"

    crop = _clean_crop(crop_raw)
    dis_clean = _clean_disease(dis_raw)
    is_healthy = dis_clean.lower() in {"healthy", "healthy leaf", "healthy leaves"}
    if is_healthy:
        dis_clean = "Healthy Leaf"
    return crop, dis_clean, is_healthy


def _classify_pathogen(disease_name: str, is_healthy: bool, conf_pct: float) -> tuple[str, str, str, str, str]:
    low = disease_name.lower()
    if is_healthy:
        return "Healthy", "ஆரோக்கியமானது", "None", "இல்லை", "low"
    if "nutrition" in low or "deficiency" in low:
        return "Nutrient Deficiency", "ஊட்டச்சத்து குறைபாடு", "Moderate", "மிதமானது", "moderate"
    if any(k in low for k in ("caterpillar", "diabrotica", "leaf miner")):
        return "Pest / Insect", "பூச்சித் தாக்குதல்", "Moderate", "மிதமானது", "moderate"
    if "mite" in low or "spider" in low:
        return "Pest / Mite", "பூச்சி / சிலந்தி", "Moderate", "மிதமானது", "moderate"
    if any(k in low for k in ("virus", "mosaic", "curl", "streak", "ring spot", "haunglongbing", "greening", "grassy shoot")):
        return "Viral / Vector", "வைரஸ்", "High", "அதிகம்", "high"
    if "bacterial" in low or "canker" in low:
        return "Bacterial", "பாக்டீரியா", "High", "அதிகம்", "high"
    high_risk = any(k in low for k in ("late blight", "black rot", "esca", "rust", "blast")) and conf_pct >= 75.0
    if high_risk:
        return "Fungal", "பூஞ்சை", "High", "அதிகம்", "high"
    return "Fungal", "பூஞ்சை", "Moderate", "மிதமானது", "moderate"


def _build_advice(crop: str, disease: str, is_healthy: bool, conf_pct: float) -> dict[str, Any]:
    dtype_en, dtype_ta, sev_en, sev_ta, sev_tone = _classify_pathogen(disease, is_healthy, conf_pct)
    crop_ta = CROP_TA_MAP.get(crop, crop)
    label_en = f"{crop} – {disease}"
    if is_healthy:
        return {
            "label": label_en,
            "crop": crop,
            "diseaseType": dtype_en,
            "severity": sev_en,
            "severityTone": sev_tone,
            "details": f"No active foliar disease detected on this {crop} leaf ({conf_pct:.1f}% confidence). Leaf tissue appears healthy and photosynthetically active.",
            "treatments": {
                "chemical": "No chemical fungicide or bactericide spray required at this stage.",
                "cultural": "Maintain balanced NPK nutrition, proper spacing, and clean field bunds.",
                "preventive": "Continue weekly leaf scouting after rain or heavy morning dew.",
            },
            "symptoms": [
                "Uniform green coloration without necrotic spots or halos.",
                "Intact leaf margins with no curling or wilting.",
                "No visible fungal spores, lesions, or mosaic mottling.",
            ],
            "conditions": {
                "humidity": "Optimal relative humidity: 55 – 75%.",
                "temperature": "Favourable crop temperature: 22 – 30 °C.",
                "weather": "Good sunlight and well-drained field airflow.",
            },
            "impacts": [
                "Full photosynthetic capacity maintained.",
                "Normal flowering and grain/fruit filling expected.",
                "Zero direct disease-related yield loss.",
            ],
            "preventionTips": [
                "Follow recommended irrigation intervals without waterlogging.",
                "Keep tools clean and monitor borders weekly.",
                "Apply soil-test based balanced fertilizer doses.",
                "Rotate crops seasonally to prevent soil-borne buildup.",
            ],
            "ta": {
                "label": f"{crop_ta} – ஆரோக்கியமான இலை",
                "crop": crop_ta,
                "diseaseType": dtype_ta,
                "severity": sev_ta,
                "details": f"இந்த {crop} இலையில் நோய் அறிகுறிகள் எதுவும் கண்டறியப்படவில்லை ({conf_pct:.1f}% நம்பகத்தன்மை). இலை ஆரோக்கியமாக உள்ளது.",
                "treatments": {
                    "chemical": "இந்த நிலையில் இரசாயனப் பூஞ்சாணக் கொல்லி தெளிக்கத் தேவையில்லை.",
                    "cultural": "சமச்சீர் உரமிடல், சரியான இடைவெளி மற்றும் வயல் தூய்மையைப் பேணவும்.",
                    "preventive": "மழை மற்றும் பனி நாட்களுக்குப் பிறகு வாராந்திர இலை கண்காணிப்பைத் தொடரவும்.",
                },
                "symptoms": [
                    "புள்ளிகள் அல்லது மஞ்சள் வளையங்கள் இல்லாத சீரான பச்சை நிறம்.",
                    "சுருக்கம் அல்லது வாடல் இல்லாத இலை விளிம்புகள்.",
                    "பூஞ்சை அல்லது வைரஸ் தேமல் அறிகுறிகள் இல்லை.",
                ],
                "conditions": {
                    "humidity": "சீரான ஈரப்பதம்: 55 – 75%.",
                    "temperature": "உகந்த வெப்பநிலை: 22 – 30 °C.",
                    "weather": "நல்ல சூரிய ஒளி மற்றும் காற்றோட்டம்.",
                },
                "impacts": [
                    "முழுமையான ஒளிச்சேர்க்கை திறன்.",
                    "சீரான பூ மற்றும் காய் வளர்ச்சி.",
                    "நோய் சார்ந்த மகசூல் இழப்பு இல்லை.",
                ],
                "preventionTips": [
                    "நீர் தேங்காத சரியான பாசன முறைகளைப் பின்பற்றவும்.",
                    "வயல் வரப்புகளைத் தூய்மையாக வைத்திருக்கவும்.",
                    "மண் பரிசோதனை அடிப்படையில் உரமிடவும்.",
                    "பயிர் சுழற்சி முறையைத் தொடர்ந்து பின்பற்றவும்.",
                ],
            },
        }

    if dtype_en == "Nutrient Deficiency":
        chem_en = "Apply soil-test guided NPK + foliar micronutrient spray (Zinc/Boron/Magnesium) and organic compost."
        chem_ta = "மண் பரிசோதனை அடிப்படையில் NPK மற்றும் இலைவழி நுண்ணூட்டச் சத்து தெளிக்கவும்."
    elif dtype_en == "Pest / Insect":
        chem_en = "Spray Neem oil (3 ml/L) or Spinosad / Emamectin benzoate if leaf damage exceeds threshold."
        chem_ta = "வேப்பெண்ணெய் (3 மி.லி/லி) அல்லது பரிந்துரைக்கப்பட்ட பூச்சிக்கொல்லி தெளிக்கவும்."
    elif dtype_en == "Bacterial":
        chem_en = "Spray Copper Oxychloride (0.25%) or Streptocycline as per local agri advisory."
        chem_ta = "வேளாண் ஆலோசனைப்படி காப்பர் ஆக்சிகுளோரைடு (0.25%) அல்லது ஸ்ட்ரெப்டோசைக்ளின் தெளிக்கவும்."
    elif dtype_en == "Viral / Vector":
        chem_en = "Control sap-sucking insect vectors (whiteflies/aphids/psyllids) using Neem oil or Imidacloprid (0.03%)."
        chem_ta = "பூச்சிகளைக் (வெள்ளை ஈ/அசுவினி) கட்டுப்படுத்த வேப்பெண்ணெய் அல்லது இமிடாக்ளோப்ரிட் (0.03%) தெளிக்கவும்."
    elif dtype_en == "Pest / Mite":
        chem_en = "Apply wettable Sulphur (0.2%) or an approved miticide targeting undersides of leaves."
        chem_ta = "இலைகளின் அடிப்பகுதியில் நனையும் கந்தகம் (0.2%) அல்லது சிலந்தி கொல்லி தெளிக்கவும்."
    else:
        chem_en = "Spray Mancozeb (0.25%), Carbendazim (0.1%), or Copper fungicide at early lesion stage."
        chem_ta = "ஆரம்ப நிலையில் மான்கோசெப் (0.25%), கார்பென்டாசிம் (0.1%) அல்லது தாமிர பூஞ்சாணக் கொல்லி தெளிக்கவும்."

    return {
        "label": label_en,
        "crop": crop,
        "diseaseType": dtype_en,
        "severity": sev_en,
        "severityTone": sev_tone,
        "details": f"Model detected {disease} symptoms on {crop} foliage ({conf_pct:.1f}% confidence). Prompt management helps limit spread to adjacent healthy leaves.",
        "treatments": {
            "chemical": chem_en,
            "cultural": f"Remove and destroy heavily infected {crop.lower()} leaves away from the field and avoid overhead watering.",
            "preventive": "Use certified disease-free planting material, balanced potash/nitrogen, and seasonal crop rotation.",
        },
        "symptoms": [
            f"Characteristic {disease.lower()} lesions, discoloration, or surface markings on foliage.",
            "Chlorotic halos or progressive spotting on stressed leaves.",
            "Reduced leaf vigour and premature drying in severe patches.",
        ],
        "conditions": {
            "humidity": "High relative humidity or prolonged leaf wetness (> 75%).",
            "temperature": "Favourable temperature window: 22 – 32 °C.",
            "weather": "Humid, overcast weather or wind-driven splash dispersal.",
        },
        "impacts": [
            "Reduces active green leaf area and photosynthesis.",
            "Can lower marketable yield by 15 – 40% if left untreated.",
            "Weakens plant tolerance during flowering and grain filling.",
        ],
        "preventionTips": [
            "Inspect lower and middle canopy leaves twice weekly.",
            "Ensure wide plant spacing and proper field drainage.",
            "Sanitize pruning tools and remove crop debris after harvest.",
            "Avoid excess nitrogen fertilization during humid spells.",
        ],
        "ta": {
            "label": f"{crop_ta} – {disease}",
            "crop": crop_ta,
            "diseaseType": dtype_ta,
            "severity": sev_ta,
            "details": f"{crop_ta} இலையில் {disease} அறிகுறிகள் கண்டறியப்பட்டுள்ளன ({conf_pct:.1f}% நம்பகத்தன்மை). உடனடி மேலாண்மை நோய் பரவலைத் தடுக்கும்.",
            "treatments": {
                "chemical": chem_ta,
                "cultural": "அதிகம் பாதிக்கப்பட்ட இலைகளை அகற்றி அழிக்கவும்; மாலை நேரத் தெளிப்பு பாசனத்தைத் தவிர்க்கவும்.",
                "preventive": "சான்றளிக்கப்பட்ட நோயற்ற விதைகள், சமச்சீர் உரம் மற்றும் பயிர் சுழற்சியைப் பின்பற்றவும்.",
            },
            "symptoms": [
                f"இலைகளில் {disease} சார்ந்த புள்ளிகள் அல்லது நிற மாற்றங்கள்.",
                "பாதிக்கப்பட்ட பகுதிகளைச் சுற்றி மஞ்சள் வளையங்கள்.",
                "தீவிர நிலையில் இலை வலு குறைந்து காய்தல்.",
            ],
            "conditions": {
                "humidity": "அதிக ஈரப்பதம் அல்லது இலை ஈரம் (> 75%).",
                "temperature": "வெப்பநிலை: 22 – 32 °C.",
                "weather": "ஈரப்பதமான மேகமூட்டம் மற்றும் காற்று/மழைச் சிதறல்.",
            },
            "impacts": [
                "இலை ஒளிச்சேர்க்கைப் பரப்பைக் குறைக்கிறது.",
                "சிகிச்சையளிக்காவிட்டால் 15 – 40% மகசூல் இழப்பு ஏற்படலாம்.",
                "பூ மற்றும் காய் பிடிப்பு திறனைப் பலவீனப்படுத்தும்.",
            ],
            "preventionTips": [
                "வாரத்திற்கு இருமுறை இலைகளை ஆய்வு செய்யவும்.",
                "சரியான பயிர் இடைவெளியும் வடிகால் வசதியும் அமைக்கவும்.",
                "அறுவடைக்குப் பின் பயிர்க்கழிவுகளை அப்புறப்படுத்தவும்.",
                "அதிக தழைச்சத்து உரமிடுவதைத் தவிர்க்கவும்.",
            ],
        },
    }


def _run_model(model_key: str, batch: np.ndarray, labels_map: dict[str, list[str]]) -> dict[str, Any]:
    spec = MODEL_SPECS[model_key]
    session, inp_name, out_name = _get_session(model_key)
    probs = session.run([out_name], {inp_name: batch})[0][0]

    labels = labels_map.get(spec["label_key"]) or []
    labels_configured = len(labels) == spec["num_classes"]

    top3_idx = [int(i) for i in np.argsort(probs)[::-1][:3]]
    top_idx = top3_idx[0]
    top_prob = float(probs[top_idx])

    top3 = []
    for idx in top3_idx:
        raw_lbl = labels[idx] if idx < len(labels) else f"Class #{idx}"
        if idx < len(labels):
            crop_name, dis_name, is_healthy = _parse_label(raw_lbl)
        else:
            crop_name, dis_name, is_healthy = "45-Crop Model", f"Class #{idx}", False
        top3.append({
            "index": idx,
            "raw_label": raw_lbl,
            "crop": crop_name,
            "disease": dis_name,
            "is_healthy": is_healthy,
            "confidence_pct": round(float(probs[idx]) * 100.0, 2),
        })

    primary = top3[0]
    if labels_configured:
        advice = _build_advice(primary["crop"], primary["disease"], primary["is_healthy"], primary["confidence_pct"])
    else:
        advice = _build_advice(primary["crop"], primary["disease"], False, primary["confidence_pct"])
        advice["label"] = f"Crop Disease Model – Class #{primary['index']}"
        advice["details"] = (
            f"Predicted output index Class #{primary['index']} ({primary['confidence_pct']:.1f}% confidence). "
            "Add the 45 ordered class labels to disease_labels.json to show the mapped crop and disease name."
        )
        advice["ta"]["label"] = f"பயிர் நோய் மாதிரி – வகுப்பு #{primary['index']}"
        advice["ta"]["details"] = (
            f"மாதிரி கணிப்பு எண் வகுப்பு #{primary['index']} ({primary['confidence_pct']:.1f}% நம்பகத்தன்மை). "
            "பயிர் மற்றும் நோய் பெயரைக் காண disease_labels.json கோப்பில் 45 வகுப்பு பெயர்களைச் சேர்க்கவும்."
        )
    return {
        "model_key": model_key,
        "model_name": spec["display_name"],
        "labels_configured": labels_configured,
        "top_prediction": primary,
        "confidence": f"{primary['confidence_pct']:.1f}%",
        "top_probability": top_prob,
        "top3": top3,
        "advice": advice,
    }


@router.get("/disease-models")
async def list_disease_models() -> dict[str, Any]:
    labels_map = _load_labels()
    items = []
    for key, spec in MODEL_SPECS.items():
        path = MODELS_DIR / spec["file"]
        size_mb = round(path.stat().st_size / (1024 * 1024), 2) if path.exists() else None
        lbls = labels_map.get(spec["label_key"]) or []
        items.append({
            "key": key,
            "display_name": spec["display_name"],
            "file": spec["file"],
            "available": path.exists(),
            "size_mb": size_mb,
            "num_classes": spec["num_classes"],
            "labels_configured": len(lbls) == spec["num_classes"],
        })
    return {"models": items}


@router.post("/predict-disease")
async def predict_disease(
    file: UploadFile = File(...),
    model: str = Form(default="auto"),
) -> dict[str, Any]:
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds 10 MB limit.")

    batch = _preprocess_image(raw_bytes)
    labels_map = _load_labels()
    req_model = model.strip().lower()

    if req_model in MODEL_SPECS:
        chosen = _run_model(req_model, batch, labels_map)
        return {"mode": req_model, "selected": chosen, "candidates": [chosen]}

    if req_model != "auto":
        raise HTTPException(status_code=400, detail="Invalid 'model'. Use 'auto', 'crop_disease', or 'plantvillage'.")

    candidates = [_run_model(k, batch, labels_map) for k in MODEL_SPECS]
    labeled = [c for c in candidates if c["labels_configured"]]
    pool = labeled if labeled else candidates
    best = max(pool, key=lambda c: c["top_probability"])
    return {
        "mode": "auto",
        "selected": best,
        "candidates": candidates,
    }
