"""
CurioCortex — how to run the project
====================================

Prerequisites (once)
  * SQL Server instance running (default: localhost\\MSSQLSERVER01) with the
    database CURIO_CORTEX_DB_DRAFT, and Backend/db/migrations/001_app_features.sql
    executed in SSMS.
  * Ollama running with the model pulled:   ollama pull qwen2.5:3b
  * Node.js 18+ for the frontend.

1) Backend (this folder) -> http://127.0.0.1:8000   (API docs: /docs)
   From the project root, in PowerShell:

       cd Backend
       ..\\venv312\\Scripts\\python -m uvicorn main:app --reload --port 8000

   Use venv312 — it has all backend packages (pyodbc, docling, chromadb ...).
   Settings can be overridden in Backend/.env (see Backend/.env.example).

2) Frontend (Frontend_final) -> http://localhost:3000
   In a second terminal, from the project root:

       cd Frontend_final
       npm install        # first time only
       npm run dev

   Frontend_final/.env.local tells the app where the backend is:
       NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
       NEXT_PUBLIC_USE_MOCK_API=false   # true = run the UI on mock data, no backend
   Restart `npm run dev` after changing .env.local.
   Production build instead of dev:   npm run build  then  npm start

3) Sign in at http://localhost:3000/sign-in
     Student: ARID email or roll number (e.g. 2025-ARID-5300)
     Teacher: e.g. waseem@biit.edu.pk
   Password for all accounts: the shared password set by the migration script.

Code layout (backend)
  app/config.py         settings (.env)
  app/db.py             SQL Server access
  app/security.py       passwords + JWT
  app/routers/*         API endpoints (auth, student, materials, practice, tutor, progress, teacher)
  app/services/*        ingestion (Docling + ChromaDB), LLM (Ollama), academic rules, notifications
  vector_db.py          ChromaDB + embedding model (shared)
"""

from app.main import app  # noqa: F401
