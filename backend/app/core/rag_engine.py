import logging
import chromadb
import httpx
from typing import Optional
from app.core.config import settings
from app.models.schemas import SourceRef

logger = logging.getLogger(__name__)

_chroma_client: Optional[chromadb.api.ClientAPI] = None
_collection = None


def _get_collection():
    global _chroma_client, _collection
    if _collection is None:
        _chroma_client = chromadb.PersistentClient(path=settings.chroma_persist_dir)
        _collection = _chroma_client.get_or_create_collection(
            name="gis_books",
            metadata={"hnsw:space": "cosine"},
        )
    return _collection


def embed_text(text: str) -> list[float]:
    """Get embedding from Ollama nomic-embed-text."""
    response = httpx.post(
        f"{settings.ollama_base_url}/api/embed",
        json={"model": settings.ollama_embed_model, "input": text},
        timeout=60,
    )
    response.raise_for_status()
    return response.json()["embeddings"][0]


def retrieve(question: str, top_k: int = 5) -> list[dict]:
    """Embed the question and find closest chunks in ChromaDB."""
    collection = _get_collection()
    if collection.count() == 0:
        logger.warning("ChromaDB collection is empty — run ingest_pdfs.py first")
        return []

    query_embedding = embed_text(question)
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(top_k, collection.count()),
        include=["documents", "metadatas", "distances"],
    )

    chunks = []
    for doc, meta, dist in zip(
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0],
    ):
        chunks.append({"text": doc, "meta": meta, "distance": dist})
    return chunks


def generate_answer(question: str, context_chunks: list[dict]) -> str:
    """Call Ollama chat with the retrieved context."""
    if not context_chunks:
        context_str = "No relevant textbook content found."
    else:
        parts = []
        for i, chunk in enumerate(context_chunks, 1):
            m = chunk["meta"]
            parts.append(
                f"[Source {i}: {m.get('book_name', 'Unknown')} p.{m.get('page_number', '?')}]\n"
                f"{chunk['text']}"
            )
        context_str = "\n\n---\n\n".join(parts)

    system_prompt = (
        "You are an expert GIS (Geographic Information Systems) tutor. "
        "Answer the student's question using the textbook excerpts below. "
        "Be thorough but clear. Always mention which book and page number supports each key point, "
        "using the format: (Source: Book Name, p. X). "
        "If the context does not contain enough information, say so honestly."
    )

    user_message = f"""Textbook Context:
{context_str}

Student Question: {question}"""

    response = httpx.post(
        f"{settings.ollama_base_url}/api/chat",
        json={
            "model": settings.ollama_chat_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message},
            ],
            "stream": False,
        },
        timeout=120,
    )
    response.raise_for_status()
    return response.json()["message"]["content"]


def query_rag(question: str, top_k: int = 5) -> tuple[str, list[SourceRef]]:
    """Full RAG pipeline: retrieve + generate."""
    chunks = retrieve(question, top_k=top_k)
    answer = generate_answer(question, chunks)

    sources = []
    seen = set()
    for chunk in chunks:
        m = chunk["meta"]
        key = (m.get("book_name", ""), m.get("page_number", 0))
        if key not in seen:
            seen.add(key)
            sources.append(SourceRef(
                book=m.get("book_name", "Unknown"),
                page=int(m.get("page_number", 0)),
                excerpt=chunk["text"][:200] + "..." if len(chunk["text"]) > 200 else chunk["text"],
            ))

    return answer, sources
