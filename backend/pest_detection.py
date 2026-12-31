import io
import json
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
import onnxruntime as ort
from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image, ImageOps

MODELS_DIR = Path(__file__).resolve().parent / "models" / "pest_detection"
MODEL_ONNX = MODELS_DIR / "pest_convnext_int8.onnx"
LABELS_JSON = MODELS_DIR / "pest_labels.json"

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
router = APIRouter(prefix="/api", tags=["pest-detection"])


@lru_cache(maxsize=1)
def _load_meta() -> dict[str, Any]:
    if not LABELS_JSON.exists():
        raise HTTPException(status_code=500, detail="pest_labels.json not found.")
    with open(LABELS_JSON, "r", encoding="utf-8") as f:
        data = json.load(f)
    if isinstance(data, list):
        return {
            "classes": data,
            "img_size": 300,
            "mean": [0.485, 0.456, 0.406],
            "std": [0.229, 0.224, 0.225],
        }
    return data


@lru_cache(maxsize=1)
def _get_session() -> tuple[ort.InferenceSession, str, str]:
    if not MODEL_ONNX.exists():
        raise HTTPException(status_code=404, detail="Compressed pest model pest_convnext_int8.onnx missing.")
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    opts.inter_op_num_threads = 1
    session = ort.InferenceSession(str(MODEL_ONNX), sess_options=opts, providers=["CPUExecutionProvider"])
    return session, session.get_inputs()[0].name, session.get_outputs()[0].name


def _preprocess_image(raw_bytes: bytes, img_size: int, mean: list[float], std: list[float]) -> np.ndarray:
    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img = ImageOps.exif_transpose(img).convert("RGB")
            img = img.resize((img_size, img_size), Image.Resampling.BILINEAR)
            arr = np.asarray(img, dtype=np.float32) / 255.0
            mean_arr = np.array(mean, dtype=np.float32).reshape(1, 1, 3)
            std_arr = np.array(std, dtype=np.float32).reshape(1, 1, 3)
            norm = (arr - mean_arr) / std_arr
            chw = np.transpose(norm, (2, 0, 1))
            return np.expand_dims(chw, axis=0)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {exc}") from exc


def _format_pest_name(raw_name: str) -> str:
    fixes = {
        "Polyphagotars onemus latus": "Polyphagotarsonemus latus",
        "Potosiabre vitarsis": "Potosia brevitarsis",
        "sericaorient alismots chulsky": "Serica orientalis Motschulsky",
        "Brevipoalpus lewisi McGregor": "Brevipalpus lewisi McGregor",
        "Panonchus citri McGregor": "Panonychus citri McGregor",
        "Phyllocoptes oleiverus ashmead": "Phyllocoptruta oleivora Ashmead",
    }
    if raw_name in fixes:
        return fixes[raw_name]
    words = raw_name.strip().split()
    return " ".join(w if w[0].isupper() else w[:1].upper() + w[1:] for w in words)


def _categorize_pest(pest_name: str, conf_pct: float) -> dict[str, str]:
    low = pest_name.lower()
    if any(k in low for k in ("mite", "spider", "penthaleus", "brevipalpus", "brevipoalpus", "polyphagotars", "colomerus", "phyllocopt", "panonchus", "panonychus")):
        return {
            "group": "mite",
            "type_en": "Acari – Mite",
            "type_ta": "சிலந்திப் பூச்சி",
            "lifecycle_en": "~ 12 – 22 days",
            "lifecycle_ta": "~ 12 – 22 நாட்கள்",
            "chem_en": "Apply Wettable Sulphur (0.2%), Abamectin, or Spiromesifen on leaf undersides.",
            "chem_ta": "இலை அடிப்பகுதியில் நனையும் கந்தகம் (0.2%) அல்லது அபாமெக்டின் தெளிக்கவும்.",
            "mon_en": "Inspect leaf undersides with a 10x hand lens weekly.",
            "mon_ta": "வாரந்தோறும் இலை அடிப்பரப்பைப் பூதக்கண்ணாடி கொண்டு சோதிக்கவும்.",
        }
    if any(k in low for k in ("aphid", "whitefly", "hopper", "cicadell", "mealybug", "scale", "toxoptera", "trialeurodes", "aleurocanthus", "icerya", "ceroplastes", "chrysomphalus", "parlatoria", "unaspis", "pseudococcus", "nipaecoccus", "lawana", "salurnis", "erythroneura", "lycorma", "miridae", "bug", "therioaphis")):
        return {
            "group": "sap",
            "type_en": "Insect – Sap Sucker",
            "type_ta": "பூச்சி – சாறு உறிஞ்சி",
            "lifecycle_en": "~ 18 – 30 days",
            "lifecycle_ta": "~ 18 – 30 நாட்கள்",
            "chem_en": "Spray Neem oil (1500 ppm), Imidacloprid, or Thiamethoxam as advised.",
            "chem_ta": "வேப்பெண்ணெய் (1500 ppm), இமிடாக்ளோப்ரிட் அல்லது தயோமெதாக்சம் தெளிக்கவும்.",
            "mon_en": "Install yellow sticky traps at canopy height for early monitoring.",
            "mon_ta": "ஆரம்பக் கண்காணிப்புக்கு பயிர் உயரத்தில் மஞ்சள் ஒட்டும் பொறிகள் வைக்கவும்.",
        }
    if any(k in low for k in ("worm", "caterpillar", "borer", "moth", "semilooper", "prodenia", "pieris", "papilio", "chlumetia", "ampelophaga", "hairy", "limacodidae", "spilosoma", "parathrene", "roller", "budworm", "earworm", "miner", "phyllocnistis", "adristyrannus")):
        return {
            "group": "caterpillar",
            "type_en": "Insect – Caterpillar / Borer",
            "type_ta": "பூச்சி – கம்பளிப்புழு / துளைப்பான்",
            "lifecycle_en": "~ 28 – 45 days",
            "lifecycle_ta": "~ 28 – 45 நாட்கள்",
            "chem_en": "Use Emamectin benzoate, Spinetoram, or Chlorantraniliprole.",
            "chem_ta": "எமாமெக்டின் பென்சோயேட், ஸ்பைனெட்டோரம் அல்லது குளோரான்ட்ரானிலிப்ரோல் தெளிக்கவும்.",
            "mon_en": "Deploy pheromone traps and scout fresh leaf whorls regularly.",
            "mon_ta": "இனக்கவர்ச்சிப் பொறிகள் அமைத்து இளம் குருத்துகளைத் தொடர்ந்து சோதிக்கவும்.",
        }
    if any(k in low for k in ("beetle", "weevil", "grub", "girdler", "wireworm", "xylotrechus", "rhytidodera", "deporaus", "sternochetus", "potosia", "serica", "lytta", "oides")):
        return {
            "group": "beetle",
            "type_en": "Insect – Beetle / Weevil",
            "type_ta": "பூச்சி – வண்டு / கூன்வண்டு",
            "lifecycle_en": "~ 35 – 65 days",
            "lifecycle_ta": "~ 35 – 65 நாட்கள்",
            "chem_en": "Apply Chlorpyrifos or Lambda-cyhalothrin at recommended field dose.",
            "chem_ta": "பரிந்துரைக்கப்பட்ட அளவில் குளோர்பைரிபாஸ் அல்லது லாம்டா-சைஹாலோத்ரின் தெளிக்கவும்.",
            "mon_en": "Set light traps at dusk and inspect stems and buds weekly.",
            "mon_ta": "மாலையில் விளக்குப் பொறிகள் வைத்து தண்டு மற்றும் மொட்டுகளைச் சோதிக்கவும்.",
        }
    if any(k in low for k in ("thrips", "scirtothrips", "odontothrips", "phloeothrips")):
        return {
            "group": "thrips",
            "type_en": "Insect – Thrips",
            "type_ta": "பூச்சி – இலைப்பேன்",
            "lifecycle_en": "~ 14 – 22 days",
            "lifecycle_ta": "~ 14 – 22 நாட்கள்",
            "chem_en": "Spray Spinosad or Fipronil targeting tender shoots and buds.",
            "chem_ta": "இளம் தளிர்கள் மற்றும் பூக்களில் ஸ்பினோசாட் அல்லது ஃபிப்ரோனில் தெளிக்கவும்.",
            "mon_en": "Place blue sticky traps to detect thrips arrival early.",
            "mon_ta": "இலைப்பேன் வருகையைக் கண்டறிய நீல ஒட்டும் பொறிகள் வைக்கவும்.",
        }
    if any(k in low for k in ("termite",)):
        return {
            "group": "termite",
            "type_en": "Insect – Termite",
            "type_ta": "பூச்சி – கறையான்",
            "lifecycle_en": "Colony perennial",
            "lifecycle_ta": "கூட்டு வாழ்வியல்",
            "chem_en": "Drench root zone with Chlorpyrifos or Imidacloprid 200 SL.",
            "chem_ta": "வேர்ப்பகுதியில் குளோர்பைரிபாஸ் அல்லது இமிடாக்ளோப்ரிட் ஊற்றவும்.",
            "mon_en": "Check dry stems, bark crevices, and soil mounds frequently.",
            "mon_ta": "உலர்ந்த தண்டுகள் மற்றும் மண் புற்றுகளைத் தொடர்ந்து பரிசோதிக்கவும்.",
        }
    if any(k in low for k in ("locust", "grasshopper", "cricket")):
        return {
            "group": "orthoptera",
            "type_en": "Insect – Locust / Cricket",
            "type_ta": "பூச்சி – வெட்டுக்கிளி / சில்வண்டு",
            "lifecycle_en": "~ 45 – 60 days",
            "lifecycle_ta": "~ 45 – 60 நாட்கள்",
            "chem_en": "Spray Lambda-cyhalothrin or apply poison bait along bunds.",
            "chem_ta": "வரப்பு ஓரங்களில் லாம்டா-சைஹாலோத்ரின் தெளிக்கவும்.",
            "mon_en": "Inspect grassy field borders and bund vegetation every week.",
            "mon_ta": "வாரந்தோறும் வரப்பு ஓரப் புற்களைப் பரிசோதிக்கவும்.",
        }
    return {
        "group": "fly",
        "type_en": "Insect – Crop Pest",
        "type_ta": "பூச்சி – பயிர் சேதப் பூச்சி",
        "lifecycle_en": "~ 20 – 35 days",
        "lifecycle_ta": "~ 20 – 35 நாட்கள்",
        "chem_en": "Apply approved targeted insecticide or pheromone/bait trap control.",
        "chem_ta": "அங்கீகரிக்கப்பட்ட பூச்சிக்கொல்லி அல்லது பொறி முறைகளைப் பயன்படுத்தவும்.",
        "mon_en": "Use sticky or attractant traps and inspect damaged foliage/fruits.",
        "mon_ta": "கவர்ச்சிப் பொறிகள் வைத்து சேதமடைந்த இலை/காய்களைக் கண்காணிக்கவும்.",
    }


def _infer_crops(pest_name: str) -> tuple[str, str]:
    low = pest_name.lower()
    if "rice" in low or "paddy" in low or "hopper" in low:
        return "Rice, Millets, Cereals", "நெல், சிறுதானியம், தானியங்கள்"
    if "jute" in low:
        return "Jute, Fibre Crops", "சணல், நார் பயிர்கள்"
    if "wheat" in low:
        return "Wheat, Barley, Cereals", "கோதுமை, பார்லி, தானியங்கள்"
    if "corn" in low or "armyworm" in low or "army worm" in low:
        return "Maize, Sorghum, Rice", "மக்காச்சோளம், சோளம், நெல்"
    if "citrus" in low or "citri" in low or "oleiverus" in low or "aleurocanthus" in low or "icerya" in low:
        return "Citrus, Orange, Lemon", "எலுமிச்சை, ஆரஞ்சு, சிட்ரஸ்"
    if "cotton" in low or "bollworm" in low or "whitefly" in low:
        return "Cotton, Tomato, Pulses", "பருத்தி, தக்காளி, பயறுகள்"
    if "mango" in low or "sternochetus" in low or "chlumetia" in low:
        return "Mango, Fruit Orchards", "மா, பழத் தோட்டங்கள்"
    if "alfalfa" in low or "pod borer" in low or "legume" in low:
        return "Pulses, Groundnut, Legumes", "பயறு வகைகள், நிலக்கடலை"
    return "Vegetables, Pulses, Field Crops", "காய்கறிகள், பயறுகள், வயல் பயிர்கள்"


def _build_pest_payload(pest_name: str, conf_pct: float) -> dict[str, Any]:
    cat = _categorize_pest(pest_name, conf_pct)
    crops_en, crops_ta = _infer_crops(pest_name)
    is_high = cat["group"] in {"caterpillar", "termite", "orthoptera"} or conf_pct >= 65.0
    sev_en = "High" if is_high else "Medium"
    sev_ta = "அதிகம்" if is_high else "மிதமானது"
    sev_tone = "high" if is_high else "medium"

    return {
        "label": pest_name,
        "confidence": f"{conf_pct:.1f}%",
        "type": cat["type_en"],
        "majorCrops": crops_en,
        "lifecycle": cat["lifecycle_en"],
        "severity": sev_en,
        "severityTone": sev_tone,
        "details": (
            f"ConvNeXt-Base identified {pest_name} ({conf_pct:.1f}% confidence). "
            "Early field scouting and integrated pest management reduce crop feeding damage."
        ),
        "controls": {
            "chemical": cat["chem_en"],
            "monitoring": cat["mon_en"],
            "cultural": "Remove heavily infested plant parts and clear alternate weed hosts.",
            "preventive": "Follow crop rotation, field sanitation, and encourage natural predators.",
        },
        "keyInfo": {
            "symptoms": "Visible pest presence, feeding damage, or sap-sucking leaf distortion.",
            "yieldLoss": "Up to 15 – 45% if left unmanaged.",
            "peakPeriod": "Warm humid vegetative to reproductive crop stages.",
            "ipm": "Combine traps, botanicals, natural enemies, and need-based sprays.",
        },
        "ta": {
            "label": pest_name,
            "type": cat["type_ta"],
            "majorCrops": crops_ta,
            "lifecycle": cat["lifecycle_ta"],
            "severity": sev_ta,
            "details": (
                f"ConvNeXt-Base மாதிரி {pest_name} பூச்சியைக் கண்டறிந்துள்ளது ({conf_pct:.1f}% நம்பகத்தன்மை). "
                "ஆரம்பக் கண்காணிப்பு பயிர் சேதத்தைத் தவிர்க்கும்."
            ),
            "controls": {
                "chemical": cat["chem_ta"],
                "monitoring": cat["mon_ta"],
                "cultural": "தாக்கப்பட்ட தாவரப் பகுதிகளையும் களைகளையும் அகற்றி அழிக்கவும்.",
                "preventive": "பயிர் சுழற்சி, வயல் தூய்மை மற்றும் இயற்கை எதிரிகளைப் பாதுகாக்கவும்.",
            },
            "keyInfo": {
                "symptoms": "பூச்சி நடமாட்டம், இலைத் துளைகள் அல்லது சாறு உறிஞ்சுதல் சேதம்.",
                "yieldLoss": "கட்டுப்படுத்தாவிட்டால் 15 – 45% வரை மகசூல் இழப்பு.",
                "peakPeriod": "வெப்பமான ஈரப்பத வளர்ச்சிப் பருவம்.",
                "ipm": "பொறிகள், தாவரக் கரைசல் மற்றும் தேவைக்கேற்ப தெளிப்பை இணைக்கவும்.",
            },
        },
    }


@router.get("/pest-models")
async def get_pest_model_info() -> dict[str, Any]:
    meta = _load_meta()
    size_mb = round(MODEL_ONNX.stat().st_size / (1024 * 1024), 2) if MODEL_ONNX.exists() else None
    return {
        "model": "ConvNeXt-Base INT8 ONNX",
        "file": MODEL_ONNX.name,
        "available": MODEL_ONNX.exists(),
        "size_mb": size_mb,
        "classes_count": len(meta["classes"]),
        "img_size": meta.get("img_size", 300),
    }


@router.post("/predict-pest")
async def predict_pest(file: UploadFile = File(...)) -> dict[str, Any]:
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds 10 MB limit.")

    meta = _load_meta()
    classes = meta["classes"]
    batch = _preprocess_image(
        raw_bytes,
        int(meta.get("img_size", 300)),
        list(meta.get("mean", [0.485, 0.456, 0.406])),
        list(meta.get("std", [0.229, 0.224, 0.225])),
    )

    session, inp_name, out_name = _get_session()
    logits = session.run([out_name], {inp_name: batch})[0][0]
    exps = np.exp(logits - np.max(logits))
    probs = exps / np.sum(exps)

    top3_idx = [int(i) for i in np.argsort(probs)[::-1][:3]]
    top3 = []
    for idx in top3_idx:
        raw_name = classes[idx] if idx < len(classes) else f"Pest #{idx}"
        clean_name = _format_pest_name(raw_name)
        conf_pct = round(float(probs[idx]) * 100.0, 2)
        top3.append({
            "index": idx,
            "raw_label": raw_name,
            "name": clean_name,
            "confidence_pct": conf_pct,
            "confidence": f"{conf_pct:.1f}%",
            "prediction": _build_pest_payload(clean_name, conf_pct),
        })

    return {
        "model": "ConvNeXt-Base INT8 ONNX (132 pest classes)",
        "selected": top3[0],
        "top3": top3,
    }
