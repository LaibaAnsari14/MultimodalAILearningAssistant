# CurioCortex: Technical Overview for Running on a GPU

This document explains how CurioCortex uses AI models today and where each one is loaded in the code. Right now everything runs on the CPU. We want to move the models to a GPU.

---

## 1. The project in brief

CurioCortex is a learning assistant for university students. Teachers upload lecture material (PDF, slides, Word, images, audio). Students then use AI features that work only from that material: a question-answering tutor (RAG) with citations, summaries, quizzes and flashcards. Students can ask in English, Roman Urdu or Urdu, by text, voice or photo.

**All AI runs locally.** No cloud APIs are used.

```
Browser (Next.js, port 3000)
     │  HTTP / JSON
     ▼
FastAPI backend (Python 3.12, Uvicorn, port 8000) ── runs on Windows 11
     │
     ├── inside the backend process (PyTorch / CTranslate2 / ONNX):
     │     • Docling            reads documents, layout + OCR
     │     • all-MiniLM-L6-v2   embeddings (sentence-transformers)
     │     • faster-whisper     speech to text
     │
     ├── Ollama (separate local server, port 11434):
     │     • qwen2.5:7b         main LLM
     │     • gemma3:4b          Urdu writing + image description (vision)
     │
     ├── ChromaDB (embedded, on disk)      vector search
     └── SQL Server                        relational data (no GPU involvement)
```

---

## 2. The AI models and how each is loaded today

| # | Model | Job | Library / runtime | Size | Where it is loaded | Current device setting |
|---|---|---|---|---|---|---|
| 1 | **qwen2.5:7b** (Q4) | Tutor answers, question classification, translating questions into English, summaries, quizzes, flashcards | Ollama | ~4.7 GB | Called over HTTP from `Backend/app/services/llm.py` | Chosen by Ollama itself. No GPU in this machine, so CPU. Context `num_ctx=8192` |
| 2 | **gemma3:4b** | (a) Writes Urdu / Roman Urdu answers. (b) Describes diagrams and photos (vision) | Ollama | ~3.4 GB | `services/language.py`, `services/media.py` → `describe_image()` | Chosen by Ollama. `num_ctx=4096` for vision |
| 3 | **faster-whisper `small`** | Transcribes lecture audio (Urdu speech is translated to English) and voice questions | CTranslate2 | ~460 MB | `Backend/app/services/media.py`, function `_model()` | **Hardcoded:** `WhisperModel(..., device="cpu", compute_type="int8")` |
| 4 | **all-MiniLM-L6-v2** | Embeds text chunks and questions for vector search | sentence-transformers (PyTorch) | ~90 MB | `Backend/vector_db.py` (top of file, loaded at import) | No device given (auto). PyTorch is the CPU-only build, so CPU |
| 5 | **Docling** (layout model + OCR) | Reads PDF/DOCX/PPTX/images: text, headings, page numbers, OCR of scans | PyTorch (layout) + RapidOCR on onnxruntime | — | `Backend/app/services/ingestion.py`, function `_get_converter()`: `DocumentConverter()` with default options | Defaults (auto). Only CPU is available: PyTorch is the CPU build and onnxruntime is the CPU package |

Model settings are in `Backend/.env` (defaults in `Backend/.env.example`):

```
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=qwen2.5:7b
OLLAMA_NUM_CTX=8192
TUTOR_TRANSLATION_MODEL=gemma3:4b
VISION_MODEL=gemma3:4b
WHISPER_MODEL=small        # tiny | base | small | medium
```

---

## 3. Current environment

| Item | Value |
|---|---|
| OS | Windows 11 Pro |
| GPU | **None.** CPU only, ~15 GB RAM |
| Python | 3.12.9, virtual environment `venv312/` |
| torch / torchvision | 2.15.0 **+cpu** / 0.29.2 |
| ctranslate2 / faster-whisper | 4.9.2 / 1.2.1 |
| onnxruntime | 1.32.0 (CPU package) |
| rapidocr | 3.10.0 |
| docling | 2.151.1 |
| sentence-transformers | 6.3.0 |
| chromadb | 1.5.9 |
| Ollama | 0.40.21 (Python client `ollama` 0.6.3) |

---

## 4. The workload: how many model calls each feature makes

| Feature | Model calls | Measured time on CPU |
|---|---|---|
| Tutor, English question | 1 embedding + 2 calls to Qwen 7B (classify, then answer) | ~30–35 s |
| Tutor, Roman Urdu / Urdu question | 1 embedding + Qwen 7B ×4 (translate, classify, answer, English definition + exam tip) + Gemma 4B ×1–2 (Urdu text, retried once if wrong language) | 1.5–5 min |
| Tutor with a photo | Docling OCR + Gemma 4B vision + the normal tutor flow | ~4–5 min |
| Tutor voice question (up to 3 min) | Whisper + the normal tutor flow | ~75 s for a short English question |
| Summary | 1 call to Qwen 7B with up to ~9,000 characters of input | ~45 s+ |
| Quiz | Qwen 7B, batches of 5 questions | 2–3 min+ |
| Material upload | Docling (or Whisper for audio, Gemma vision for images) + MiniLM embeddings of all chunks | Depends on size |

How these run:
- **Tutor requests are synchronous.** The HTTP request stays open until the answer is ready.
- **Uploads are processed one at a time** on a background thread, behind a global lock, because Docling and the embeddings were not considered thread-safe.
- **Urdu questions use both LLMs one after the other.** On this machine Ollama unloads one model to load the other, which adds load time. Ideally both stay loaded in VRAM at the same time.
- The first request after start-up is slower because models are loaded on first use.

---

## 5. Rough memory needs

| Model | Approx. memory |
|---|---|
| qwen2.5:7b (Q4) + KV cache for 8192 context | ~5.5–6 GB |
| gemma3:4b + vision | ~4–5 GB |
| Whisper small | ~0.5–1 GB |
| MiniLM | < 0.5 GB |
| Docling layout model | ~0.5–1 GB |
| **All loaded at once** | **~11–13 GB** |

These are estimates, not measurements on a GPU.

---

## 6. Questions for you

1. **Hardware:** which GPU and how much VRAM do we need to keep both Ollama models loaded together? Is a 12 GB or 16 GB card enough, or should only the LLMs go on the GPU?
2. **Ollama:** is installing the NVIDIA driver enough for Ollama to use the GPU on Windows? Which settings should we use (e.g. `OLLAMA_MAX_LOADED_MODELS`, `OLLAMA_KEEP_ALIVE`, `OLLAMA_NUM_PARALLEL`)?
3. **PyTorch:** which CUDA build of torch/torchvision should replace `2.15.0+cpu` in `venv312`, for Docling and sentence-transformers?
4. **Whisper:** what `device` / `compute_type` should we use instead of `cpu` / `int8` (e.g. `cuda` / `float16`)? Which CUDA / cuDNN libraries does CTranslate2 4.9 need on Windows? Could we then use `medium` for better Urdu?
5. **OCR:** should we switch to `onnxruntime-gpu`, or tell Docling to use the CUDA accelerator explicitly?
6. **Concurrency:** with a GPU, can we remove the one-upload-at-a-time lock, and can the tutor serve several students at once?
7. **Model upgrades:** with more VRAM, is a larger model (e.g. Qwen 2.5 14B, Gemma 3 12B) worth the speed cost for answer quality and Urdu?
