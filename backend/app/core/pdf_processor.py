import re
import fitz  # PyMuPDF
import logging
from pathlib import Path
from dataclasses import dataclass

logger = logging.getLogger(__name__)

MIN_CHARS_PER_PAGE = 50  # pages with fewer chars are treated as scanned

# Patterns to clean extracted text
_MULTI_NEWLINE = re.compile(r"\n{3,}")
_HYPHEN_BREAK = re.compile(r"-\n(\w)")   # re-join hyphenated line breaks
_WHITESPACE_NORM = re.compile(r"[ \t]{2,}")


@dataclass
class PageChunk:
    text: str
    book_name: str
    page_number: int
    chunk_index: int


def clean_text(text: str) -> str:
    text = _HYPHEN_BREAK.sub(r"\1", text)       # rejoin hyphenated words
    text = text.replace("\n", " ")               # collapse line breaks to spaces
    text = _WHITESPACE_NORM.sub(" ", text)       # collapse multiple spaces
    return text.strip()


def split_into_chunks(text: str, chunk_size: int, chunk_overlap: int) -> list[str]:
    """Split text at sentence boundaries within chunk_size characters."""
    chunks = []
    start = 0
    n = len(text)

    while start < n:
        end = min(start + chunk_size, n)

        if end < n:
            # Try to break at the last sentence boundary (. ! ?) before end
            boundary = max(
                text.rfind(". ", start, end),
                text.rfind("? ", start, end),
                text.rfind("! ", start, end),
            )
            if boundary > start + chunk_size // 2:
                end = boundary + 2  # include the punctuation + space
            else:
                # Fall back to word boundary
                space = text.rfind(" ", start, end)
                if space > start:
                    end = space + 1

        chunk = text[start:end].strip()
        if len(chunk) >= 30:  # skip tiny fragments
            chunks.append(chunk)

        # Overlap: step back by chunk_overlap chars, but start at a word boundary
        step = max(end - start - chunk_overlap, chunk_size // 4)
        next_start = start + step
        # Advance to next word boundary
        if next_start < n and text[next_start - 1] != " ":
            space = text.find(" ", next_start)
            if space != -1 and space < next_start + 50:
                next_start = space + 1

        if next_start <= start:
            next_start = end  # safety: always advance

        start = next_start

    return chunks


def extract_text_pymupdf(pdf_path: Path) -> list[tuple[int, str]]:
    pages = []
    try:
        doc = fitz.open(str(pdf_path))
        for i, page in enumerate(doc):
            text = page.get_text()
            pages.append((i + 1, clean_text(text)))
        doc.close()
    except Exception as e:
        logger.error(f"PyMuPDF failed on {pdf_path.name}: {e}")
    return pages


def ocr_page(pdf_path: Path, page_num: int) -> str:
    try:
        import pytesseract
        from pdf2image import convert_from_path

        images = convert_from_path(str(pdf_path), first_page=page_num, last_page=page_num, dpi=200)
        if images:
            return clean_text(pytesseract.image_to_string(images[0]))
    except ImportError:
        logger.warning("pytesseract/pdf2image not available — skipping OCR")
    except Exception as e:
        logger.error(f"OCR failed on {pdf_path.name} page {page_num}: {e}")
    return ""


def process_pdf(pdf_path: Path, chunk_size: int = 800, chunk_overlap: int = 100) -> list[PageChunk]:
    book_name = pdf_path.stem
    raw_pages = extract_text_pymupdf(pdf_path)

    chunks: list[PageChunk] = []
    for page_num, text in raw_pages:
        if len(text) < MIN_CHARS_PER_PAGE:
            text = ocr_page(pdf_path, page_num)

        if not text.strip():
            continue

        page_chunks = split_into_chunks(text, chunk_size, chunk_overlap)
        for idx, chunk_text in enumerate(page_chunks):
            chunks.append(PageChunk(
                text=chunk_text,
                book_name=book_name,
                page_number=page_num,
                chunk_index=idx,
            ))

    return chunks
