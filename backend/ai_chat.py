import asyncio
import base64
import io
import json
import os
import wave
from pathlib import Path
from typing import Any

import httpx
import websockets
from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

ENV_PATH = Path(__file__).resolve().parent / ".env"
GEMINI_LIVE_MODEL = "models/gemini-live-1"
GEMINI_LIVE_WS_BASE = (
    "wss://generativelanguage.googleapis.com/ws/"
    "google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent"
)
GEMINI_REST_BASE = "https://generativelanguage.googleapis.com/v1beta/models"

CHAT_MODELS: dict[str, dict[str, Any]] = {
    "gemini-live-1": {
        "id": "gemini-live-1",
        "provider": "google",
        "label": "Gemini Live 1 (Voice & Text)",
        "supports_voice": True,
    },
    "gemini-3.5-flash": {
        "id": "gemini-3.5-flash",
        "provider": "google",
        "label": "Gemini 3.5 Flash",
        "supports_voice": False,
    },
    "gemini-3.5-flash-lite": {
        "id": "gemini-3.5-flash-lite",
        "provider": "google",
        "label": "Gemini 3.5 Flash Lite",
        "supports_voice": False,
    },
    "claude-haiku-5-5": {
        "id": "claude-haiku-5-5",
        "provider": "nexus",
        "label": "Claude Haiku 5.5",
        "supports_voice": False,
    },
    "qwen3-32b-v1": {
        "id": "qwen3-32b-v1",
        "provider": "nexus",
        "label": "Qwen3 32B v1",
        "supports_voice": False,
    },
    "nova-lite": {
        "id": "nova-lite",
        "provider": "nexus",
        "label": "Amazon Nova Lite",
        "supports_voice": False,
    },
    "nova-micro": {
        "id": "nova-micro",
        "provider": "nexus",
        "label": "Amazon Nova Micro",
        "supports_voice": False,
    },
    "glm-4.7-flash": {
        "id": "glm-4.7-flash",
        "provider": "nexus",
        "label": "GLM 4.7 Flash",
        "supports_voice": False,
    },
    "gemma-4-e2b": {
        "id": "gemma-4-e2b",
        "provider": "nexus",
        "label": "Gemma 4 E2B",
        "supports_voice": False,
    },
    "llama3-8b-instruct": {
        "id": "llama3-8b-instruct",
        "provider": "nexus",
        "label": "Llama 3 8B Instruct",
        "supports_voice": False,
    },
    "mistral-7b-instruct": {
        "id": "mistral-7b-instruct",
        "provider": "nexus",
        "label": "Mistral 7B Instruct",
        "supports_voice": False,
    },
}

router = APIRouter(prefix="/api", tags=["ai-chat"])


class ChatAttachment(BaseModel):
    name: str = Field(default="attachment", max_length=200)
    mime_type: str = Field(default="image/jpeg", max_length=100)
    data_base64: str | None = None
    text_content: str | None = None


class ChatTurn(BaseModel):
    role: str = Field(..., pattern="^(user|assistant|model)$")
    text: str = Field(default="", max_length=4000)


class ChatRequest(BaseModel):
    model: str = Field(default="gemini-live-1", max_length=100)
    message: str = Field(default="", max_length=4000)
    lang: str = Field(default="en")
    district: str = Field(default="Erode")
    history: list[ChatTurn] = Field(default_factory=list)
    attachments: list[ChatAttachment] = Field(default_factory=list)
    include_audio: bool = Field(default=True)


def _get_gemini_api_key() -> str:
    load_dotenv(ENV_PATH, override=True)
    key = (os.getenv("GEMINI_API_KEY") or "").strip().strip('"').strip("'")
    if not key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is missing in backend/.env.",
        )
    return key


def _get_nexus_config() -> tuple[str, str]:
    load_dotenv(ENV_PATH, override=True)
    key = (os.getenv("nexus_api") or os.getenv("NEXUS_API_KEY") or "").strip().strip('"').strip("'")
    url = (os.getenv("nexus_url") or os.getenv("NEXUS_BASE_URL") or "").strip().strip('"').strip("'").rstrip("/")
    if not key or not url:
        raise HTTPException(
            status_code=500,
            detail="nexus_api or nexus_url is missing in backend/.env.",
        )
    return key, url


def _build_openai_messages(payload: ChatRequest, *, include_images: bool = True) -> list[dict[str, Any]]:
    msgs: list[dict[str, Any]] = [
        {"role": "system", "content": _build_system_instruction(payload.lang, payload.district)}
    ]
    for turn in payload.history[-8:]:
        clean_t = turn.text.strip()
        if not clean_t:
            continue
        msgs.append({
            "role": "assistant" if turn.role in {"assistant", "model"} else "user",
            "content": clean_t,
        })

    text_notes: list[str] = []
    image_parts: list[dict[str, Any]] = []
    for att in payload.attachments[:4]:
        if att.data_base64 and att.mime_type.startswith("image/"):
            if include_images:
                raw_b64 = att.data_base64.split(",", 1)[-1]
                image_parts.append({
                    "type": "image_url",
                    "image_url": {"url": f"data:{att.mime_type};base64,{raw_b64}"},
                })
            else:
                text_notes.append(f"[Attached image: {att.name}]")
        elif att.text_content:
            text_notes.append(f"[Attached file: {att.name}]\n{att.text_content[:3000]}")
        else:
            text_notes.append(f"[Attached file: {att.name} ({att.mime_type})]")

    user_text = payload.message.strip()
    if text_notes:
        joined = "\n\n".join(text_notes)
        user_text = f"{user_text}\n\n{joined}".strip()
    if not user_text and image_parts:
        user_text = (
            "இந்தப் படத்தை ஆய்வு செய்து பயிர் நோய், பூச்சி அல்லது பராமரிப்பு ஆலோசனை தரவும்."
            if payload.lang.strip().lower().startswith("ta")
            else "Inspect the attached field/leaf image and give concise crop health and treatment advice."
        )

    if image_parts:
        content: list[dict[str, Any]] = [{"type": "text", "text": user_text or "Analyze image."}]
        content.extend(image_parts)
        msgs.append({"role": "user", "content": content})
    else:
        msgs.append({"role": "user", "content": user_text or "Hello"})
    return msgs


def _pcm_to_wav_base64(pcm_bytes: bytes, sample_rate: int = 24000) -> str | None:
    if not pcm_bytes:
        return None
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)  # 16-bit PCM
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def _build_system_instruction(lang: str, district: str) -> str:
    is_ta = lang.strip().lower().startswith("ta")
    lang_rule = (
        "Always reply in natural, clear Tamil script (தமிழ்), using practical metric agricultural units."
        if is_ta
        else "Reply in clear, concise English tailored for Indian farmers."
    )
    return (
        f"You are SmartAgri AI Farm Expert assisting a farmer in {district} district, Tamil Nadu, India. "
        f"{lang_rule} "
        "Give direct, practical agronomy advice on crop diseases, pests, NPK fertilizers, irrigation, and seasons. "
        "Be super concise: reply in 1 to 2 short spoken sentences (under 28 words total) so answers arrive fast."
    )


def _build_gemini_turns(payload: ChatRequest) -> list[dict[str, Any]]:
    turns: list[dict[str, Any]] = []
    for turn in payload.history[-8:]:
        clean_t = turn.text.strip()
        if not clean_t:
            continue
        turns.append({
            "role": "model" if turn.role in {"assistant", "model"} else "user",
            "parts": [{"text": clean_t}],
        })

    current_parts: list[dict[str, Any]] = []
    text_notes: list[str] = []
    for att in payload.attachments[:4]:
        if att.data_base64 and att.mime_type.startswith("image/"):
            raw_b64 = att.data_base64.split(",", 1)[-1]
            current_parts.append({
                "inlineData": {
                    "mimeType": att.mime_type,
                    "data": raw_b64,
                }
            })
        elif att.text_content:
            snippet = att.text_content[:3000]
            text_notes.append(f"[Attached file: {att.name}]\n{snippet}")
        else:
            text_notes.append(f"[Attached file: {att.name} ({att.mime_type})]")

    user_text = payload.message.strip()
    if text_notes:
        joined = "\n\n".join(text_notes)
        user_text = f"{user_text}\n\n{joined}".strip()
    if not user_text and current_parts:
        user_text = (
            "இந்தப் படத்தை ஆய்வு செய்து பயிர் நோய், பூச்சி அல்லது பராமரிப்பு ஆலோசனை தரவும்."
            if payload.lang.strip().lower().startswith("ta")
            else "Inspect the attached field/leaf image and give concise crop health and treatment advice."
        )
    if user_text:
        current_parts.append({"text": user_text})

    turns.append({"role": "user", "parts": current_parts})
    return turns


async def _run_gemini_live_turn(payload: ChatRequest, api_key: str) -> dict[str, Any]:
    ws_url = f"{GEMINI_LIVE_WS_BASE}?key={api_key}"
    system_text = _build_system_instruction(payload.lang, payload.district)
    turns = _build_gemini_turns(payload)

    transcript_chunks: list[str] = []
    text_chunks: list[str] = []
    pcm_buffer = bytearray()

    async with websockets.connect(ws_url, max_size=8 * 1024 * 1024, open_timeout=15) as ws:
        await ws.send(json.dumps({
            "setup": {
                "model": GEMINI_LIVE_MODEL,
                "systemInstruction": {"parts": [{"text": system_text}]},
                "generationConfig": {"responseModalities": ["AUDIO"]},
                "outputAudioTranscription": {},
            }
        }))
        await asyncio.wait_for(ws.recv(), timeout=15)

        await ws.send(json.dumps({
            "clientContent": {
                "turns": turns,
                "turnComplete": True,
            }
        }))

        while True:
            raw_msg = await asyncio.wait_for(ws.recv(), timeout=30)
            msg = json.loads(raw_msg)
            sc = msg.get("serverContent") or {}

            out_tx = sc.get("outputTranscription")
            if isinstance(out_tx, dict) and out_tx.get("text"):
                transcript_chunks.append(out_tx["text"])

            model_turn = sc.get("modelTurn") or {}
            for part in model_turn.get("parts") or []:
                if part.get("text"):
                    text_chunks.append(part["text"])
                inline = part.get("inlineData") or {}
                mime = str(inline.get("mimeType") or "")
                b64_data = inline.get("data")
                if b64_data and mime.startswith("audio/") and payload.include_audio:
                    pcm_buffer.extend(base64.b64decode(b64_data))

            if sc.get("turnComplete"):
                break

    reply_text = "".join(transcript_chunks).strip() or "".join(text_chunks).strip()
    if not reply_text:
        reply_text = (
            "மன்னிக்கவும், பதில் பெற முடியவில்லை. மீண்டும் முயற்சிக்கவும்."
            if payload.lang.strip().lower().startswith("ta")
            else "I could not generate a response right now. Please try again."
        )

    wav_b64 = _pcm_to_wav_base64(bytes(pcm_buffer)) if payload.include_audio else None
    return {
        "model": GEMINI_LIVE_MODEL,
        "reply": reply_text,
        "audio_base64": wav_b64,
        "audio_mime": "audio/wav" if wav_b64 else None,
    }


@router.get("/chat-models")
async def list_chat_models() -> dict[str, Any]:
    return {"models": list(CHAT_MODELS.values())}


async def _run_google_text(model_id: str, payload: ChatRequest, api_key: str) -> dict[str, Any]:
    body = {
        "systemInstruction": {"parts": [{"text": _build_system_instruction(payload.lang, payload.district)}]},
        "contents": _build_gemini_turns(payload),
    }
    url = f"{GEMINI_REST_BASE}/{model_id}:generateContent"
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(url, params={"key": api_key}, json=body)
    if resp.status_code != 200:
        raise HTTPException(status_code=resp.status_code, detail=f"Google model error: {resp.text[:300]}")
    data = resp.json()
    parts = (((data.get("candidates") or [{}])[0]).get("content") or {}).get("parts") or []
    reply = "".join(str(p.get("text") or "") for p in parts).strip()
    return {"model": model_id, "reply": reply or "No response returned.", "audio_base64": None, "audio_mime": None}


async def _run_nexus_chat(model_id: str, payload: ChatRequest, api_key: str, base_url: str) -> dict[str, Any]:
    url = f"{base_url}/v1/chat/completions"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    msgs = _build_openai_messages(payload, include_images=True)
    async with httpx.AsyncClient(timeout=35.0) as client:
        resp = await client.post(url, headers=headers, json={"model": model_id, "messages": msgs, "max_tokens": 500})
        if resp.status_code == 400 and any(att.data_base64 for att in payload.attachments):
            msgs = _build_openai_messages(payload, include_images=False)
            resp = await client.post(url, headers=headers, json={"model": model_id, "messages": msgs, "max_tokens": 500})
    if resp.status_code != 200:
        raise HTTPException(status_code=resp.status_code, detail=f"Nexus model error: {resp.text[:300]}")
    data = resp.json()
    reply = str((((data.get("choices") or [{}])[0]).get("message") or {}).get("content") or "").strip()
    return {"model": model_id, "reply": reply or "No response returned.", "audio_base64": None, "audio_mime": None}


@router.post("/chat")
async def chat_with_model(payload: ChatRequest) -> dict[str, Any]:
    if not payload.message.strip() and not payload.attachments:
        raise HTTPException(status_code=400, detail="Message or attachment is required.")

    model_id = payload.model.strip() or "gemini-live-1"
    spec = CHAT_MODELS.get(model_id)
    if not spec:
        raise HTTPException(status_code=400, detail=f"Unsupported chat model '{model_id}'.")

    if spec["provider"] == "nexus":
        n_key, n_url = _get_nexus_config()
        return await _run_nexus_chat(model_id, payload, n_key, n_url)

    g_key = _get_gemini_api_key()
    if model_id != "gemini-live-1":
        return await _run_google_text(model_id, payload, g_key)

    try:
        return await _run_gemini_live_turn(payload, g_key)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Gemini Live 1 session error: {exc}",
        ) from exc


@router.post("/chat-stream")
async def chat_stream_with_model(payload: ChatRequest) -> StreamingResponse:
    """Stream text (and 24 kHz PCM voice only for gemini-live-1) over NDJSON."""
    if not payload.message.strip() and not payload.attachments:
        raise HTTPException(status_code=400, detail="Message or attachment is required.")

    model_id = payload.model.strip() or "gemini-live-1"
    spec = CHAT_MODELS.get(model_id)
    if not spec:
        raise HTTPException(status_code=400, detail=f"Unsupported chat model '{model_id}'.")

    stream_headers = {
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
    }

    if spec["provider"] == "nexus":
        n_key, n_url = _get_nexus_config()

        async def nexus_generator():
            url = f"{n_url}/v1/chat/completions"
            headers = {"Authorization": f"Bearer {n_key}", "Content-Type": "application/json"}
            has_img = any(att.data_base64 for att in payload.attachments)
            try:
                async with httpx.AsyncClient(timeout=45.0) as client:
                    for allow_img in ([True, False] if has_img else [False]):
                        msgs = _build_openai_messages(payload, include_images=allow_img)
                        req_body = {"model": model_id, "messages": msgs, "stream": True, "max_tokens": 500}
                        async with client.stream("POST", url, headers=headers, json=req_body) as resp:
                            if resp.status_code == 400 and allow_img:
                                continue
                            if resp.status_code != 200:
                                err_txt = (await resp.aread()).decode(errors="ignore")[:300]
                                yield json.dumps({"type": "error", "message": f"Nexus error ({resp.status_code}): {err_txt}"}) + "\n"
                                return
                            async for line in resp.aiter_lines():
                                if not line.startswith("data:"):
                                    continue
                                data_str = line[5:].strip()
                                if data_str == "[DONE]":
                                    break
                                chunk = json.loads(data_str)
                                delta = (((chunk.get("choices") or [{}])[0]).get("delta") or {}).get("content")
                                if delta:
                                    yield json.dumps({"type": "text", "delta": delta}, ensure_ascii=False) + "\n"
                            yield json.dumps({"type": "done"}) + "\n"
                            return
            except Exception as exc:
                yield json.dumps({"type": "error", "message": f"Nexus stream error: {exc}"}) + "\n"

        return StreamingResponse(nexus_generator(), media_type="application/x-ndjson", headers=stream_headers)

    api_key = _get_gemini_api_key()
    if model_id != "gemini-live-1":
        # Text-only streaming for Gemini 3.5 Flash / Flash Lite
        async def google_text_generator():
            url = f"{GEMINI_REST_BASE}/{model_id}:streamGenerateContent"
            body = {
                "systemInstruction": {"parts": [{"text": _build_system_instruction(payload.lang, payload.district)}]},
                "contents": _build_gemini_turns(payload),
            }
            try:
                async with httpx.AsyncClient(timeout=45.0) as client:
                    async with client.stream("POST", url, params={"key": api_key, "alt": "sse"}, json=body) as resp:
                        if resp.status_code != 200:
                            err_txt = (await resp.aread()).decode(errors="ignore")[:300]
                            yield json.dumps({"type": "error", "message": f"Google error ({resp.status_code}): {err_txt}"}) + "\n"
                            return
                        async for line in resp.aiter_lines():
                            if not line.startswith("data:"):
                                continue
                            data_str = line[5:].strip()
                            if not data_str:
                                continue
                            chunk = json.loads(data_str)
                            parts = (((chunk.get("candidates") or [{}])[0]).get("content") or {}).get("parts") or []
                            for p in parts:
                                if p.get("text"):
                                    yield json.dumps({"type": "text", "delta": p["text"]}, ensure_ascii=False) + "\n"
                yield json.dumps({"type": "done"}) + "\n"
            except Exception as exc:
                yield json.dumps({"type": "error", "message": f"Google stream error: {exc}"}) + "\n"

        return StreamingResponse(google_text_generator(), media_type="application/x-ndjson", headers=stream_headers)

    # Voice + Text streaming exclusively for gemini-live-1
    ws_url = f"{GEMINI_LIVE_WS_BASE}?key={api_key}"
    system_text = _build_system_instruction(payload.lang, payload.district)
    turns = _build_gemini_turns(payload)

    async def event_generator():
        try:
            async with websockets.connect(ws_url, max_size=8 * 1024 * 1024, open_timeout=15) as ws:
                await ws.send(json.dumps({
                    "setup": {
                        "model": GEMINI_LIVE_MODEL,
                        "systemInstruction": {"parts": [{"text": system_text}]},
                        "generationConfig": {"responseModalities": ["AUDIO"]},
                        "outputAudioTranscription": {},
                    }
                }))
                await asyncio.wait_for(ws.recv(), timeout=15)

                await ws.send(json.dumps({
                    "clientContent": {
                        "turns": turns,
                        "turnComplete": True,
                    }
                }))

                while True:
                    raw_msg = await asyncio.wait_for(ws.recv(), timeout=30)
                    msg = json.loads(raw_msg)
                    sc = msg.get("serverContent") or {}

                    out_tx = sc.get("outputTranscription")
                    if isinstance(out_tx, dict) and out_tx.get("text"):
                        yield json.dumps({"type": "text", "delta": out_tx["text"]}, ensure_ascii=False) + "\n"

                    model_turn = sc.get("modelTurn") or {}
                    for part in model_turn.get("parts") or []:
                        if part.get("text"):
                            yield json.dumps({"type": "text", "delta": part["text"]}, ensure_ascii=False) + "\n"
                        inline = part.get("inlineData") or {}
                        mime = str(inline.get("mimeType") or "")
                        b64_data = inline.get("data")
                        if b64_data and mime.startswith("audio/") and payload.include_audio:
                            yield json.dumps({
                                "type": "audio",
                                "data": b64_data,
                                "mimeType": mime,
                            }) + "\n"

                    if sc.get("turnComplete"):
                        yield json.dumps({"type": "done"}) + "\n"
                        break
        except Exception as exc:
            yield json.dumps({"type": "error", "message": f"Gemini Live 1 stream error: {exc}"}) + "\n"

    return StreamingResponse(
        event_generator(),
        media_type="application/x-ndjson",
        headers=stream_headers,
    )


@router.websocket("/live-voice")
async def live_voice_chat(websocket: WebSocket) -> None:
    """Bidirectional audio relay between the browser mic/speaker and Gemini Live 1."""
    await websocket.accept()
    lang = websocket.query_params.get("lang", "en")
    district = websocket.query_params.get("district", "Erode")

    try:
        api_key = _get_gemini_api_key()
    except HTTPException as exc:
        await websocket.send_json({"type": "error", "message": str(exc.detail)})
        await websocket.close(code=1011)
        return

    ws_url = f"{GEMINI_LIVE_WS_BASE}?key={api_key}"
    is_ta = lang.strip().lower().startswith("ta")
    voice_instruction = (
        f"You are SmartAgri AI Farm Expert in a live spoken conversation with a farmer in {district}, Tamil Nadu. "
        + (
            "Speak naturally in clear Tamil (தமிழ்). Keep replies concise (1 to 3 short spoken sentences) without markdown formatting."
            if is_ta
            else "Speak naturally in clear, friendly English. Keep replies concise (1 to 3 short spoken sentences) without markdown formatting."
        )
    )

    try:
        async with websockets.connect(ws_url, max_size=8 * 1024 * 1024, open_timeout=15) as upstream:
            await upstream.send(json.dumps({
                "setup": {
                    "model": GEMINI_LIVE_MODEL,
                    "systemInstruction": {"parts": [{"text": voice_instruction}]},
                    "generationConfig": {"responseModalities": ["AUDIO"]},
                    "inputAudioTranscription": {},
                    "outputAudioTranscription": {},
                }
            }))

            # Wait for setupComplete from Gemini Live 1
            await asyncio.wait_for(upstream.recv(), timeout=15)
            await websocket.send_json({"type": "ready", "model": GEMINI_LIVE_MODEL})

            async def forward_client_to_gemini() -> None:
                try:
                    while True:
                        raw = await websocket.receive_text()
                        msg = json.loads(raw)
                        kind = msg.get("type")
                        if kind == "audio" and msg.get("data"):
                            await upstream.send(json.dumps({
                                "realtimeInput": {
                                    "audio": {
                                        "mimeType": "audio/pcm;rate=16000",
                                        "data": msg["data"],
                                    }
                                }
                            }))
                        elif kind == "text" and msg.get("text"):
                            await upstream.send(json.dumps({
                                "clientContent": {
                                    "turns": [{"role": "user", "parts": [{"text": str(msg["text"])}]}],
                                    "turnComplete": True,
                                }
                            }))
                        elif kind == "stop":
                            break
                except WebSocketDisconnect:
                    return

            async def forward_gemini_to_client() -> None:
                try:
                    async for raw_msg in upstream:
                        data = json.loads(raw_msg)
                        sc = data.get("serverContent") or {}
                        if not sc:
                            continue

                        in_tx = sc.get("inputTranscription")
                        if isinstance(in_tx, dict) and in_tx.get("text"):
                            await websocket.send_json({
                                "type": "input_transcript",
                                "text": in_tx["text"],
                            })

                        out_tx = sc.get("outputTranscription")
                        if isinstance(out_tx, dict) and out_tx.get("text"):
                            await websocket.send_json({
                                "type": "output_transcript",
                                "text": out_tx["text"],
                            })

                        model_turn = sc.get("modelTurn") or {}
                        for part in model_turn.get("parts") or []:
                            inline = part.get("inlineData") or {}
                            mime = str(inline.get("mimeType") or "")
                            if inline.get("data") and mime.startswith("audio/"):
                                await websocket.send_json({
                                    "type": "audio",
                                    "data": inline["data"],
                                    "mimeType": mime,
                                })

                        if sc.get("interrupted"):
                            await websocket.send_json({"type": "interrupted"})

                        if sc.get("turnComplete"):
                            await websocket.send_json({"type": "turn_complete"})
                except websockets.ConnectionClosed:
                    return

            t_up = asyncio.create_task(forward_client_to_gemini())
            t_down = asyncio.create_task(forward_gemini_to_client())
            done, pending = await asyncio.wait(
                [t_up, t_down],
                return_when=asyncio.FIRST_COMPLETED,
            )
            for p in pending:
                p.cancel()
            for d in done:
                exc = d.exception()
                if exc and not isinstance(exc, (WebSocketDisconnect, asyncio.CancelledError)):
                    raise exc
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_json({"type": "error", "message": f"Gemini Live 1 voice error: {exc}"})
        except Exception:
            pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass
