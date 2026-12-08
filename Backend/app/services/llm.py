"""
Ollama access. `chat_json` asks the model for strict JSON and parses it
defensively (small local models occasionally wrap JSON in prose).
"""

import json
import logging
import re

from fastapi import HTTPException
from ollama import Client

from ..config import settings

log = logging.getLogger("curio.llm")
_client = Client(host=settings.ollama_host)


def client() -> Client:
    """The shared Ollama client (used directly for image input)."""
    return _client


def _options(temperature: float) -> dict:
    return {"num_ctx": settings.ollama_num_ctx, "temperature": temperature}


def chat_text(system: str, user: str, temperature: float = 0.3, model: str | None = None) -> str:
    try:
        response = _client.chat(
            model=model or settings.ollama_model,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
            options=_options(temperature),
        )
    except Exception as exc:  # connection refused, model missing, ...
        log.exception("Ollama request failed")
        raise HTTPException(503, f"The AI model is unavailable. Make sure Ollama is running ({exc}).")
    # Reasoning models (e.g. qwen3) may put their thinking in <think>...</think>; keep only the reply.
    return re.sub(r"<think>.*?</think>", "", response["message"]["content"], flags=re.S).strip()


def _parse_json(text: str):
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}|\[.*\]", text, re.S)
        if match:
            try:
                return json.loads(match.group(0))
            except json.JSONDecodeError:
                pass
    return None


def chat_json(system: str, user: str, temperature: float = 0.2, retries: int = 1):
    """Return parsed JSON (dict/list) or raise 502 if the model never produced valid JSON."""
    for attempt in range(retries + 1):
        try:
            response = _client.chat(
                model=settings.ollama_model,
                messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
                format="json",
                options=_options(temperature),
            )
        except Exception as exc:
            log.exception("Ollama request failed")
            raise HTTPException(503, f"The AI model is unavailable. Make sure Ollama is running ({exc}).")
        parsed = _parse_json(response["message"]["content"])
        if parsed is not None:
            return parsed
        log.warning("Model returned invalid JSON (attempt %s)", attempt + 1)
    raise HTTPException(502, "The AI model returned an unexpected response. Please try again.")


def build_context(chunks: list[dict], max_chars: int) -> str:
    """Join chunks ([p.N] tagged) up to max_chars, sampling evenly from long documents."""
    if not chunks:
        return ""
    total = sum(len(c["text"]) for c in chunks)
    if total > max_chars:
        step = total / max_chars
        picked, budget = [], 0
        for i in range(0, len(chunks), max(1, int(step))):
            picked.append(chunks[i])
            budget += len(chunks[i]["text"])
            if budget >= max_chars:
                break
        chunks = picked
    parts = []
    for c in chunks:
        page = f"[p.{c['page']}] " if c.get("page") else ""
        heading = f"({c['heading']}) " if c.get("heading") else ""
        parts.append(f"{page}{heading}{c['text']}")
    return "\n\n".join(parts)[:max_chars]
