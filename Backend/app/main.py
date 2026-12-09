"""
CurioCortex API — FastAPI application.

Run from the Backend folder:
    ..\\venv312\\Scripts\\python -m uvicorn main:app --reload --port 8000
Interactive API docs: http://127.0.0.1:8000/docs
"""

import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .config import settings
from .db import Db, get_db
from .routers import admin, auth, avatar, exam_prep, materials, notifications, practice, progress, student, teacher, tutor
from .services import llm, schema

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")



@asynccontextmanager
async def lifespan(_: FastAPI):
    schema.ensure_schema()  # migrations 002/003 + first admin account, if missing
    yield


app = FastAPI(
    lifespan=lifespan,
    title="CurioCortex API",
    description="Multimodal AI Learning Assistant — students, teachers, admins, materials, bilingual RAG tutor, practice, exam preparation and progress.",
    version="2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins,
    # Local development: the Next.js dev server moves to 3001, 3002... when 3000 is busy.
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth, avatar, student, notifications, materials, practice, exam_prep, tutor, progress, teacher, admin):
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
