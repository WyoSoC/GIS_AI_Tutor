from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import courses, rag, quiz

app = FastAPI(title="GIS AI Tutor API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(courses.router)
app.include_router(rag.router)
app.include_router(quiz.router)


@app.get("/health")
def health():
    return {"status": "ok"}
