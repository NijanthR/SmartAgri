import os
import sys
import time
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from crop_production import router as crop_production_router
from crop_recommendation import router as crop_recommendation_router
from disease_prediction import router as disease_prediction_router
from pest_detection import router as pest_detection_router
from ai_chat import router as ai_chat_router

ENV_PATH = BACKEND_DIR / ".env"
load_dotenv(ENV_PATH)

OPENWEATHER_URL = "https://api.openweathermap.org/data/2.5/weather"
OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
CACHE_TTL_SECONDS = 300

# Coordinates for all 38 Tamil Nadu districts selectable in SmartAgri AI Settings
DISTRICT_COORDS: dict[str, tuple[float, float]] = {
    "ariyalur": (11.1401, 79.0786),
    "chengalpattu": (12.6819, 79.9888),
    "chennai": (13.0827, 80.2707),
    "coimbatore": (11.0168, 76.9558),
    "cuddalore": (11.7480, 79.7714),
    "dharmapuri": (12.1211, 78.1582),
    "dindigul": (10.3624, 77.9695),
    "erode": (11.3410, 77.7172),
    "kallakurichi": (11.7383, 78.9639),
    "kancheepuram": (12.8342, 79.7036),
    "kanniyakumari": (8.0883, 77.5385),
    "karur": (10.9601, 78.0766),
    "krishnagiri": (12.5186, 78.2137),
    "madurai": (9.9252, 78.1198),
    "mayiladuthurai": (11.1018, 79.6524),
    "nagapattinam": (10.7672, 79.8449),
    "namakkal": (11.2189, 78.1674),
    "nilgiris": (11.4102, 76.6950),
    "perambalur": (11.2342, 78.8807),
    "pudukkottai": (10.3833, 78.8001),
    "ramanathapuram": (9.3639, 78.8395),
    "ranipet": (12.9224, 79.3335),
    "salem": (11.6643, 78.1460),
    "sivaganga": (9.8433, 78.4809),
    "tenkasi": (8.9590, 77.3152),
    "thanjavur": (10.7870, 79.1378),
    "theni": (10.0104, 77.4768),
    "thoothukudi": (8.7642, 78.1348),
    "tiruchirappalli": (10.7905, 78.7047),
    "tirunelveli": (8.7139, 77.7567),
    "tirupathur": (12.4950, 78.5678),
    "tiruppur": (11.1085, 77.3411),
    "tiruvallur": (13.1439, 79.9089),
    "tiruvannamalai": (12.2253, 79.0747),
    "tiruvarur": (10.7661, 79.6344),
    "vellore": (12.9165, 79.1325),
    "viluppuram": (11.9401, 79.4861),
    "virudhunagar": (9.5872, 77.9514),
}

WMO_CONDITIONS: dict[int, tuple[str, str]] = {
    0: ("Clear Sky", "Clear"),
    1: ("Mainly Clear", "Clear"),
    2: ("Partly Cloudy", "Clouds"),
    3: ("Overcast Clouds", "Clouds"),
    45: ("Mist", "Mist"),
    48: ("Foggy", "Mist"),
    51: ("Light Drizzle", "Drizzle"),
    53: ("Moderate Drizzle", "Drizzle"),
    55: ("Dense Drizzle", "Drizzle"),
    61: ("Light Rain", "Rain"),
    63: ("Moderate Rain", "Rain"),
    65: ("Heavy Rain", "Rain"),
    80: ("Rain Showers", "Rain"),
    81: ("Moderate Showers", "Rain"),
    82: ("Heavy Showers", "Rain"),
    95: ("Thunderstorm", "Thunderstorm"),
    96: ("Thunderstorm", "Thunderstorm"),
    99: ("Heavy Thunderstorm", "Thunderstorm"),
}

_weather_cache: dict[str, tuple[float, int, dict[str, Any]]] = {}

app = FastAPI(
    title="SmartAgri AI Backend",
    description="FastAPI service providing live OpenWeather field conditions by Tamil Nadu district.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(crop_production_router)
app.include_router(crop_recommendation_router)
app.include_router(disease_prediction_router)
app.include_router(pest_detection_router)
app.include_router(ai_chat_router)


def get_openweather_api_key() -> str:
    load_dotenv(ENV_PATH, override=True)
    key = (
        os.getenv("weatherapi")
        or os.getenv("OPENWEATHER_API_KEY")
        or os.getenv("WEATHER_API_KEY")
        or ""
    )
    return key.strip().strip('"').strip("'")


def format_rainfall(rain_mm: float) -> str:
    if rain_mm <= 0:
        return "0 mm"
    if rain_mm == int(rain_mm):
        return f"{int(rain_mm)} mm"
    return f"{rain_mm:.1f} mm"


def build_weather_payload(
    *,
    display_district: str,
    temp_c: int,
    feels_like_c: int,
    humidity_pct: int,
    wind_kmh: int,
    rainfall_mm: float,
    condition_desc: str,
    condition_main: str,
    icon_code: str,
    source: str,
) -> dict[str, Any]:
    return {
        "district": display_district,
        "state": "Tamil Nadu",
        "location": f"{display_district}, Tamil Nadu",
        "temp_c": temp_c,
        "temp_display": f"{temp_c}°C",
        "condition": condition_desc,
        "condition_main": condition_main,
        "icon_code": icon_code,
        "humidity_pct": humidity_pct,
        "humidity_display": f"{humidity_pct}%",
        "wind_kmh": wind_kmh,
        "wind_display": f"{wind_kmh} km/h",
        "rainfall_mm": round(rainfall_mm, 2),
        "rainfall_display": format_rainfall(rainfall_mm),
        "feels_like_c": feels_like_c,
        "feels_like_display": f"{feels_like_c}°C",
        "source": source,
    }


async def fetch_open_meteo_backup(
    client: httpx.AsyncClient,
    lat: float,
    lon: float,
    display_district: str,
) -> dict[str, Any]:
    resp = await client.get(
        OPEN_METEO_URL,
        params={
            "latitude": lat,
            "longitude": lon,
            "current": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m",
            "wind_speed_unit": "kmh",
        },
    )
    resp.raise_for_status()
    current = resp.json().get("current") or {}

    temp_c = round(float(current.get("temperature_2m", 28.0)))
    feels_like_c = round(float(current.get("apparent_temperature", temp_c)))
    humidity_pct = int(round(float(current.get("relative_humidity_2m", 65.0))))
    wind_kmh = round(float(current.get("wind_speed_10m", 10.0)))
    rainfall_mm = float(
        current.get("rain", current.get("precipitation", 0.0)) or 0.0
    )
    wmo_code = int(current.get("weather_code", 2))
    condition_desc, condition_main = WMO_CONDITIONS.get(
        wmo_code, ("Partly Cloudy", "Clouds")
    )

    return build_weather_payload(
        display_district=display_district,
        temp_c=temp_c,
        feels_like_c=feels_like_c,
        humidity_pct=humidity_pct,
        wind_kmh=wind_kmh,
        rainfall_mm=rainfall_mm,
        condition_desc=condition_desc,
        condition_main=condition_main,
        icon_code="02d",
        source="open-meteo-fallback",
    )


@app.get("/api/health")
async def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "weather_key_configured": bool(get_openweather_api_key()),
    }


@app.get("/api/weather")
async def get_district_weather(
    district: str = Query(default="Erode", min_length=1, max_length=80),
    refresh: bool = Query(default=False),
) -> dict[str, Any]:
    api_key = get_openweather_api_key()
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="OpenWeather API key ('weatherapi') is missing in backend/.env.",
        )

    clean_district = district.strip() or "Erode"
    cache_key = clean_district.lower()
    now = time.monotonic()

    if not refresh and cache_key in _weather_cache:
        cached_at, ttl, cached_payload = _weather_cache[cache_key]
        if now - cached_at < ttl:
            return cached_payload

    coords = DISTRICT_COORDS.get(cache_key)
    params: dict[str, Any] = {
        "appid": api_key,
        "units": "metric",
    }
    if coords:
        params["lat"], params["lon"] = coords
    else:
        params["q"] = f"{clean_district},Tamil Nadu,IN"

    display_district = (
        clean_district.title() if coords else clean_district
    )

    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            response = await client.get(OPENWEATHER_URL, params=params)
        except httpx.RequestError as exc:
            if coords:
                fallback = await fetch_open_meteo_backup(
                    client, coords[0], coords[1], display_district
                )
                return fallback
            raise HTTPException(
                status_code=502,
                detail=f"Failed to reach OpenWeather API: {exc}",
            ) from exc

        if response.status_code == 200:
            raw = response.json()
            main = raw.get("main") or {}
            wind = raw.get("wind") or {}
            rain = raw.get("rain") or {}
            weather_info = (raw.get("weather") or [{}])[0]

            temp_c = round(float(main.get("temp", 28.0)))
            feels_like_c = round(float(main.get("feels_like", temp_c)))
            humidity_pct = int(round(float(main.get("humidity", 65.0))))
            wind_kmh = round(float(wind.get("speed", 0.0)) * 3.6)
            rainfall_mm = float(rain.get("1h", rain.get("3h", 0.0)) or 0.0)

            condition_desc = str(
                weather_info.get("description")
                or weather_info.get("main")
                or "Clear Sky"
            ).title()
            condition_main = str(weather_info.get("main") or "Clear")
            icon_code = str(weather_info.get("icon") or "02d")
            resolved_name = (
                display_district if coords else (raw.get("name") or display_district)
            )

            result = build_weather_payload(
                display_district=resolved_name,
                temp_c=temp_c,
                feels_like_c=feels_like_c,
                humidity_pct=humidity_pct,
                wind_kmh=wind_kmh,
                rainfall_mm=rainfall_mm,
                condition_desc=condition_desc,
                condition_main=condition_main,
                icon_code=icon_code,
                source="openweather",
            )
            _weather_cache[cache_key] = (now, CACHE_TTL_SECONDS, result)
            return result

        # Newly created OpenWeather keys often return HTTP 401 for 10-120 min until activated.
        # Serve live district weather via coordinates backup with a short 30s TTL so OpenWeather
        # takes over automatically as soon as the key becomes active.
        if response.status_code == 401 and coords:
            try:
                fallback = await fetch_open_meteo_backup(
                    client, coords[0], coords[1], display_district
                )
                _weather_cache[cache_key] = (now, 30, fallback)
                return fallback
            except httpx.HTTPError:
                pass

        try:
            err_msg = response.json().get("message", response.text)
        except ValueError:
            err_msg = response.text
        raise HTTPException(
            status_code=response.status_code,
            detail=f"OpenWeather API error: {err_msg}",
        )
