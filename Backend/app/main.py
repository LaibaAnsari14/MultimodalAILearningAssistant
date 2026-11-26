"""
CurioCortex API — FastAPI application.

Run from the Backend folder:
    ..\\venv312\\Scripts\\python -m uvicorn main:app --reload --port 8000
Interactive API docs: http://127.0.0.1:8000/docs
"""

import logging

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .config import settings
from .db import Db, get_db
from .routers import auth, materials, notifications, practice, progress, student, teacher, tutor
from .services import llm

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

app = FastAPI(
    title="CurioCortex API",
    description="Multimodal AI Learning Assistant — students, teachers, materials, RAG tutor, practice and progress.",
    version="2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth, student, notifications, materials, practice, tutor, progress, teacher):
    app.include_router(r.router)


@app.get("/", tags=["health"])
def health(db: Db = Depends(get_db)):
    db.scalar("SELECT 1")
    return {"message": "CurioCortex backend is running", "database": settings.db_name, "model": settings.ollama_model}


# ---- Legacy endpoint kept for existing scripts --------------------------------


class ChatRequest(BaseModel):
    question: str


@app.post("/chat", tags=["legacy"])
def legacy_chat(request: ChatRequest):
    return {"answer": llm.chat_text("You are a helpful study assistant.", request.question)}
