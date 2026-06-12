# GIS AI Tutor

A retrieval-augmented (RAG) AI tutor for Geographic Information Systems, built on locally hosted LLMs. Students ask GIS questions and get answers grounded in a curated library of GIS textbooks, with quiz generation and course-aligned content.

## Architecture

- **Backend** — FastAPI (`backend/`), with API routes for RAG chat (`rag.py`), quiz generation (`quiz.py`), and courses (`courses.py`). Uses [Ollama](https://ollama.com) for both chat (`gemma4`) and embeddings (`nomic-embed-text`), with ChromaDB as the vector store. Managed with [uv](https://docs.astral.sh/uv/).
- **Frontend** — React + TypeScript + Vite + Tailwind (`frontend/`).
- **Ingestion** — `scripts/ingest_pdfs.py` reads PDFs from `data/GIS_Books/`, extracts text (OCR fallback for scanned pages), embeds, and stores in ChromaDB.

> **Note:** the `data/` directory (source PDFs and the ChromaDB index) is not in this repository. Supply your own PDFs in `data/GIS_Books/` and run the ingestion script.

## Requirements

- Python 3.12+ and [uv](https://docs.astral.sh/uv/)
- Node.js 18+
- A running [Ollama](https://ollama.com) instance with:
  ```sh
  ollama pull gemma4:latest
  ollama pull nomic-embed-text:latest
  ```

## Setup

```sh
cp .env.example .env          # adjust Ollama URL/models if needed

# Ingest your PDF library
mkdir -p data/GIS_Books       # place PDFs here
uv run --project backend python scripts/ingest_pdfs.py

# Run (two terminals)
./start_backend.sh            # FastAPI on :8000
./start_frontend.sh           # Vite dev server
```

## Configuration

All settings live in `.env` (see `.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama endpoint |
| `OLLAMA_CHAT_MODEL` | `gemma4:latest` | Chat/tutoring model |
| `OLLAMA_EMBED_MODEL` | `nomic-embed-text:latest` | Embedding model |
| `RAG_TOP_K` | `5` | Passages retrieved per query |
| `CHUNK_SIZE` / `CHUNK_OVERLAP` | `800` / `100` | Ingestion chunking |

---

Maintained by [Dr. Jian Gong](https://www.uwyo.edu/soc/people/faculty/jian-gong.html) · School of Computing, University of Wyoming
