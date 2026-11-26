"""
Entry point: `uvicorn main:app --reload` (run from the Backend folder).

The application lives in the `app/` package:
  app/config.py         settings (.env)
  app/db.py             SQL Server access
  app/security.py       passwords + JWT
  app/routers/*         API endpoints (auth, student, materials, practice, tutor, progress, teacher)
  app/services/*        ingestion (Docling + ChromaDB), LLM (Ollama), academic rules, notifications
  vector_db.py          ChromaDB + embedding model (shared)
"""

from app.main import app  # noqa: F401
