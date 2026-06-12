#!/usr/bin/env python3
"""
PDF ingestion pipeline for GIS AI Tutor.
Reads PDFs from data/GIS_Books/, extracts text (OCR fallback for scanned pages),
generates embeddings via Ollama nomic-embed-text, and stores in ChromaDB.

Usage:
    cd GIS_AI_Tutor
    uv run --project backend python scripts/ingest_pdfs.py
    uv run --project backend python scripts/ingest_pdfs.py --reset   # clear and re-ingest
    uv run --project backend python scripts/ingest_pdfs.py --status  # show progress only
"""

import sys
import argparse
import logging
import time
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

import httpx
import chromadb
from app.core.config import settings
from app.core.pdf_processor import process_pdf

LOG_FILE = Path(__file__).parent.parent / "data" / "ingest_log.txt"
BATCH_SIZE = 48  # chunks per embedding request

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler(LOG_FILE, mode="a"),
    ],
)
logger = logging.getLogger(__name__)


def embed_batch(texts: list[str], timeout: int = 180) -> list[list[float]]:
    resp = httpx.post(
        f"{settings.ollama_base_url}/api/embed",
        json={"model": settings.ollama_embed_model, "input": texts},
        timeout=timeout,
    )
    resp.raise_for_status()
    return resp.json()["embeddings"]


def show_status(collection):
    count = collection.count()
    print(f"\nCollection 'gis_books' — {count:,} chunks stored")
    if count > 0:
        meta = collection.get(include=["metadatas"])["metadatas"]
        books = sorted({m["book_name"] for m in meta})
        print(f"Books ingested: {len(books)}")
        for b in books:
            print(f"  ✓ {b[:80]}")
    print()


def ingest(reset: bool = False):
    books_dir = Path(settings.books_dir)
    pdf_files = sorted(books_dir.glob("*.pdf"))
    logger.info(f"=== Ingestion started {datetime.now().isoformat()} ===")
    logger.info(f"Found {len(pdf_files)} PDF files in {books_dir}")

    client = chromadb.PersistentClient(path=settings.chroma_persist_dir)

    if reset:
        try:
            client.delete_collection("gis_books")
            logger.info("Deleted existing collection")
        except Exception:
            pass

    collection = client.get_or_create_collection(
        name="gis_books",
        metadata={"hnsw:space": "cosine"},
    )

    # Determine which books are already ingested
    existing_meta = (
        collection.get(include=["metadatas"])["metadatas"]
        if collection.count() > 0
        else []
    )
    ingested_books = {m["book_name"] for m in existing_meta}
    pending = [p for p in pdf_files if p.stem not in ingested_books]

    logger.info(f"Already ingested: {len(ingested_books)} books")
    logger.info(f"Pending: {len(pending)} books")

    if not pending:
        logger.info("Nothing to do — all books are already ingested.")
        show_status(collection)
        return

    failed_books: list[str] = []
    start_time = time.time()

    for book_idx, pdf_path in enumerate(pending, 1):
        book_name = pdf_path.stem
        elapsed = time.time() - start_time
        pct = (book_idx - 1) / len(pending) * 100
        if book_idx > 1:
            eta = elapsed / (book_idx - 1) * (len(pending) - book_idx + 1)
            eta_str = str(timedelta(seconds=int(eta)))
        else:
            eta_str = "calculating…"

        logger.info(
            f"[{book_idx}/{len(pending)}  {pct:.0f}%  ETA {eta_str}] {pdf_path.name[:70]}"
        )

        try:
            chunks = process_pdf(
                pdf_path,
                chunk_size=settings.chunk_size,
                chunk_overlap=settings.chunk_overlap,
            )
        except Exception as e:
            logger.error(f"  FAILED to process: {e}")
            failed_books.append(book_name)
            continue

        if not chunks:
            logger.warning(f"  No text extracted — skipping")
            continue

        logger.info(f"  {len(chunks)} chunks extracted")

        # Embed and upsert in batches
        total_stored = 0
        for batch_start in range(0, len(chunks), BATCH_SIZE):
            batch = chunks[batch_start: batch_start + BATCH_SIZE]
            texts = [c.text for c in batch]

            for attempt in range(3):
                try:
                    embeddings = embed_batch(texts)
                    break
                except Exception as e:
                    if attempt == 2:
                        logger.error(f"  Embedding batch {batch_start} failed after 3 tries: {e}")
                        embeddings = None
                    else:
                        time.sleep(2 ** attempt)

            if embeddings is None:
                continue

            ids = [f"{book_name}__p{c.page_number}__c{c.chunk_index}" for c in batch]
            metadatas = [
                {
                    "book_name": c.book_name,
                    "page_number": c.page_number,
                    "chunk_index": c.chunk_index,
                }
                for c in batch
            ]
            collection.upsert(
                ids=ids,
                documents=texts,
                embeddings=embeddings,
                metadatas=metadatas,
            )
            total_stored += len(batch)

        logger.info(f"  Stored {total_stored} chunks  (collection total: {collection.count():,})")

    total_elapsed = timedelta(seconds=int(time.time() - start_time))
    logger.info(f"\n=== Ingestion complete in {total_elapsed} ===")
    logger.info(f"Total chunks in collection: {collection.count():,}")

    if failed_books:
        logger.warning(f"Failed books ({len(failed_books)}):")
        for b in failed_books:
            logger.warning(f"  ✗ {b}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Ingest GIS PDFs into ChromaDB")
    parser.add_argument("--reset", action="store_true", help="Delete existing collection before ingesting")
    parser.add_argument("--status", action="store_true", help="Show ingestion status and exit")
    args = parser.parse_args()

    if args.status:
        client = chromadb.PersistentClient(path=settings.chroma_persist_dir)
        col = client.get_or_create_collection("gis_books")
        show_status(col)
    else:
        ingest(reset=args.reset)
