# CurioCortex — Multimodal AI Learning Assistant

| Part | Folder | Tech |
|---|---|---|
| Frontend (student + teacher web app) | `Frontend_final/` | Next.js 14, Tailwind |
| Backend API | `Backend/` | FastAPI, pyodbc (SQL Server), Docling (text + OCR), ChromaDB + MiniLM embeddings, Ollama (`qwen2.5:3b`) |
| Relational DB | SQL Server `localhost\MSSQLSERVER01` → `CURIO_CORTEX_DB_DRAFT` | |
| Vector DB | `vector_database/` | ChromaDB (persistent) |

## 1. Database (once)

Open `Backend/db/migrations/001_app_features.sql` in SSMS and press **Execute**.
It only *adds* tables/columns (safe to run again) and gives every account the shared password **`Curio@123`**.

## 2. Run

Three terminals, from the project root:

```powershell
# Ollama (if not already running as a service)
ollama serve

# Backend  -> http://127.0.0.1:8000   (API docs: http://127.0.0.1:8000/docs)
cd Backend
..\venv312\Scripts\python -m uvicorn main:app --reload --port 8000

# Frontend -> http://localhost:3000
cd Frontend_final
npm run dev
```

`Frontend_final/.env.local` points the app at the backend (`NEXT_PUBLIC_USE_MOCK_API=false`).
Set it to `true` to run the UI on built-in mock data without the backend. Restart `npm run dev` after changing it.

## 3. Sign in

| Role | Sign in with | Password |
|---|---|---|
| Student | ARID email or roll number, e.g. `2025-arid-5300@biit.edu.pk` / `2025-ARID-5300` | `Curio@123` |
| Teacher | e.g. `waseem@biit.edu.pk` | `Curio@123` |

Students land on `/home`, teachers on `/teacher`.

## 4. How content flows

1. **Teacher** → Uploads: pick course, section (or *All Sections*), week, file → *Upload & Process*.
   The processing screen shows: upload → text extraction & OCR (Docling) → topic detection → semantic index (ChromaDB).
   Headings in the material become the week's sub-topics in the **Topic Tracker**; enrolled students get a notification.
2. **Students** see the material under Materials, and the AI features (Tutor, Summary, Quiz, Flashcards) work from the indexed text.
3. A student can upload their own material; choosing **Public** sends a review request to the section's teacher (approve once / always, or decline with a note).

## Notes

- Ollama runs on CPU here: summaries take ~45 s, a 10-question quiz ~2–3 min, tutor answers ~15 s.
- The tutor accepts text and images (OCR). Voice questions are planned (the mic button is disabled for now); uploaded audio/video materials are stored and playable but not transcribed yet.
- No mail server is configured: **Forgot password** logs the reset link in the backend console (valid 15 min); it opens `/reset-password`.
- Backend configuration lives in `Backend/.env` (see `Backend/.env.example`).
