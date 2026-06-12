from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    ollama_base_url: str = "http://localhost:11434"
    ollama_chat_model: str = "gemma4:latest"
    ollama_embed_model: str = "nomic-embed-text:latest"

    chroma_persist_dir: str = str(Path(__file__).parents[3] / "data" / "chroma_db")
    books_dir: str = str(Path(__file__).parents[3] / "data" / "GIS_Books")
    courses_json: str = str(Path(__file__).parents[1] / "data" / "courses.json")

    rag_top_k: int = 5
    chunk_size: int = 800
    chunk_overlap: int = 100

    class Config:
        env_file = ".env"


settings = Settings()
