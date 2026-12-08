"""
Audio and image processing.

Audio / video  -> text   with Whisper (faster-whisper, runs locally on the CPU).
  * Lecture recordings and videos: speech in any language is turned into
    ENGLISH text (Whisper's "translate" task when the speech isn't English), so
    it can be searched together with the English notes.
  * Tutor voice questions: speech is written down in the language it was spoken
    (English, or Urdu in Urdu script), so the tutor's language step (see
    language.py) answers in the student's language.

Image -> text            with a vision model through Ollama (VISION_MODEL).
  * OCR (Docling) only reads the words in an image. The vision model also
    describes diagrams, charts, flowcharts and handwriting layout, so pictures
    with little text become searchable and the tutor can explain a photo.

Both models are loaded on first use and then reused.
"""

import logging
import re
import threading
from pathlib import Path

from ..config import settings

log = logging.getLogger("curio.media")

AUDIO_EXT = {".mp3", ".m4a", ".wav", ".ogg", ".webm", ".aac", ".flac", ".opus"}
VIDEO_EXT = {".mp4", ".mov", ".mkv", ".avi", ".webm"}
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"}

WINDOW_SECONDS = 60  # transcript blocks of about one minute

_whisper = None
_whisper_lock = threading.Lock()


# ----------------------------------------------------------------- audio


def _model():
    global _whisper
    with _whisper_lock:
        if _whisper is None:
            from faster_whisper import WhisperModel  # type: ignore

            log.info("Loading Whisper model %s (first use)", settings.whisper_model)
            _whisper = WhisperModel(settings.whisper_model, device="cpu", compute_type="int8")
        return _whisper


def _stamp(seconds: float) -> str:
    s = int(seconds)
    return f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60:02d}:{s % 60:02d}"


def _decode(path: str | Path):
    """Any audio/video file -> 16 kHz mono float32 samples (what Whisper expects).

    Done here instead of by faster-whisper, whose own decoder passes an argument
    that newer PyAV versions no longer accept."""
    import av  # type: ignore
    import numpy as np

    resampler = av.AudioResampler(format="s16", layout="mono", rate=16000)
    parts = []
    with av.open(str(path)) as container:
        if not container.streams.audio:
            raise ValueError("The file has no sound track.")
        for frame in container.decode(audio=0):
            for out in resampler.resample(frame):
                parts.append(out.to_ndarray().reshape(-1))
        for out in resampler.resample(None):  # flush
            parts.append(out.to_ndarray().reshape(-1))
    if not parts:
        return np.zeros(0, dtype=np.float32)
    return np.concatenate(parts).astype(np.float32) / 32768.0


def transcribe(path: str | Path, to_english: bool = False) -> dict:
    """Speech -> text.

    to_english=False: text in the spoken language (Urdu speech -> Urdu script).
    to_english=True:  non-English speech is translated into English by Whisper.
    Returns {text, language, duration, segments: [{start, end, text}]}.
    """
    model = _model()
    audio = _decode(path)
    with _whisper_lock:  # one transcription at a time (CPU-bound)
        # The language is detected from the first 30 s before any decoding happens
        # (segments is a lazy generator), so switching to "translate" costs little.
        segments, info = model.transcribe(audio, vad_filter=True, beam_size=1)
        language = info.language
        if to_english and language != "en":
            segments, info = model.transcribe(audio, vad_filter=True, beam_size=1, task="translate")
        segs = [{"start": s.start, "end": s.end, "text": s.text.strip()} for s in segments if s.text.strip()]
    return {
        "text": " ".join(s["text"] for s in segs),
        "language": language,
        "duration": int(info.duration or 0),
        "segments": segs,
    }


def transcript_blocks(segments: list[dict]) -> list[dict]:
    """Group segments into ~1-minute blocks headed 'Transcript 03:00–04:00' (the
    ingestion pipeline turns blocks into chunks; these headings are not topics)."""
    blocks, current, start = [], [], None
    for s in segments:
        if start is None:
            start = s["start"]
        current.append(s["text"])
        if s["end"] - start >= WINDOW_SECONDS:
            blocks.append({"text": " ".join(current), "heading": f"Transcript {_stamp(start)}–{_stamp(s['end'])}", "page": None})
            current, start = [], None
    if current:
        blocks.append({"text": " ".join(current), "heading": f"Transcript {_stamp(start or 0)}–{_stamp(segments[-1]['end'])}", "page": None})
    return blocks


# ----------------------------------------------------------------- images

DESCRIBE_PROMPT = (
    "You are helping a university student study. Describe this image for their study notes, in English. "
    "If it is a diagram, chart, graph, flowchart, tree, table or figure: say what it shows, its parts and labels, "
    "and how they are connected. Copy any important text, formulas or numbers exactly. "
    "If it is a photo of handwritten or printed notes, write out the content. Do not guess beyond what is visible. "
    "Start directly with the description (no introduction). Plain text without markdown, at most 200 words."
)


def describe_image(path: str | Path) -> str:
    """Vision model description of an image ('' if no vision model is set up or it fails)."""
    if not settings.vision_model:
        return ""
    from . import llm

    try:
        response = llm.client().chat(
            model=settings.vision_model,
            messages=[{"role": "user", "content": DESCRIBE_PROMPT, "images": [str(path)]}],
            options={"num_ctx": 4096, "temperature": 0.1},
        )
        text = response["message"]["content"].strip()
        text = re.sub(r"^(here(?:'|’)?s|here is)[^\n]*:\s*", "", text, flags=re.I)  # drop "Here's a description..."
        return re.sub(r"[*#`]+", "", text).strip()  # plain text for the notes
    except Exception:  # noqa: BLE001 - image understanding is extra; OCR still works without it
        log.exception("Image description failed for %s (VISION_MODEL=%s)", path, settings.vision_model)
        return ""
