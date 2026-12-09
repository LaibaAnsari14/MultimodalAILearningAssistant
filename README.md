# CurioCortex — Multimodal AI Learning Assistant

| Part | Folder | Tech |
|---|---|---|
| Frontend (student + teacher + admin web app) | `Frontend_final/` | Next.js 14, Tailwind |
| Backend API | `Backend/` | FastAPI, pyodbc (SQL Server), Docling (text + OCR), ChromaDB + MiniLM embeddings, Ollama (`qwen2.5:7b` answers, `gemma3:4b` Urdu + image descriptions), faster-whisper (speech to text) |
| Relational DB | SQL Server `localhost\MSSQLSERVER01` → `CURIO_CORTEX_DB_DRAFT` | |
| Vector DB | `vector_database/` | ChromaDB (persistent) |

## 1. Database (once)

Open `Backend/db/migrations/001_app_features.sql` in SSMS and press **Execute**.
It only *adds* tables/columns (safe to run again) and gives every account the shared password **`Curio@123`**.
Migrations `002`–`004` are applied automatically when the backend starts (they also create the first admin account).

## 2. Install the AI models (once)

```powershell
ollama pull qwen2.5:7b      # main model: answers, summaries, quizzes
ollama pull gemma3:4b       # Urdu / Roman Urdu answers + image descriptions
venv312\Scripts\python -m pip install faster-whisper   # speech to text (the Whisper model downloads on first use)
```

## 3. Run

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

## 4. Sign in

| Role | Sign in with | Password |
|---|---|---|
| Student | ARID email or roll number, e.g. `2025-arid-5300@biit.edu.pk` / `2025-ARID-5300` | `Curio@123` |
| Teacher | e.g. `waseem@biit.edu.pk` | `Curio@123` |
| Admin | `admin@curiocortex.edu` (created on first start) | `Curio@123` (change it under Users) |

Students land on `/home`, teachers on `/teacher`, admins on `/admin`.

See **[HOW_IT_WORKS.md](HOW_IT_WORKS.md)** for how every feature works and which API endpoint does what.

## 5. How content flows

1. **Teacher** → Uploads: pick course, section (or *All Sections*), week, file → *Upload & Process*.
   The processing screen shows: upload → text extraction & OCR (Docling) → topic detection → semantic index (ChromaDB).
   Audio lectures are transcribed with Whisper (Urdu speech is translated to English); images also get a description of the diagram from the vision model.
   Headings in the material become the week's sub-topics in the **Topic Tracker**; enrolled students get a notification.
2. **Students** see the material under Materials, and the AI features (Tutor, Summary, Quiz, Flashcards) work from the indexed text.
3. **Exam preparation** (`/exam-prep`): by default weeks 1–8 = mid-terms, 9–16 = finals; the course's teachers can change the weeks on their **Exams** screen. Topics marked taught by *every* teacher of a course become common topics; teachers can also add topics from any week (a whole week or one topic) or remove topics. Exam summaries and quizzes are generated only from the resulting exam topics.
4. The **tutor** understands English, Roman Urdu and Urdu: non-English questions are translated to English for the search, then the answer is shown in Urdu (written by `gemma3:4b`) with an English definition and an exam-answer tip. Students can also ask by **voice** (mic button, Whisper) or attach a **photo/diagram** (OCR + vision description). The app's own interface stays in English.
5. A student can upload their own material; choosing **Public** sends a review request to the section's teacher (approve once / always, or decline with a note).

## Notes

- Ollama runs on CPU here with `qwen2.5:7b`: tutor answers take ~30 s (measured). Summaries and quizzes were ~45 s and ~2–3 min with the older 3B model and will be somewhat slower now. To trade quality for speed, set `OLLAMA_MODEL=qwen2.5:3b` in `Backend/.env`.
- The tutor accepts text, images (OCR + vision description) and voice questions (up to 3 minutes). Uploaded audio materials are transcribed (video uploads are not allowed) so the tutor, summaries and quizzes can use them.
- Urdu questions take longer (two models are used; see HOW_IT_WORKS.md section 16). Set `TUTOR_TRANSLATION_MODEL=` (empty) to use only Qwen, which is faster but writes poorer Urdu.
- No mail server is configured: **Forgot password** logs the reset link in the backend console (valid 15 min); it opens `/reset-password`.
- Backend configuration lives in `Backend/.env` (see `Backend/.env.example`).
