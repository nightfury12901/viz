"""
Document extraction + OCR script for PDF, PPTX, PPT, DOCX, and EPUB files.
Outputs JSON to stdout:
{
  "page_count": int,
  "pages": [{"page": int, "text": str, "headings": [str], "has_ocr": bool, "formulas": [str]}],
  "headings": [str],
  "topics": [str],
  "metadata": {}
}
"""

import json
import re
import sys
import os
from collections import Counter

FORMULA_PATTERN = re.compile(r"(?:[A-Za-z]+\([^)]+\)\s*=|[=∑∫√±≤≥≠≈→←]|[\^_][{0-9A-Za-z]+)")


def detect_formulas(text: str) -> list[str]:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    formulas = []
    for line in lines:
        if 4 <= len(line) <= 140 and FORMULA_PATTERN.search(line):
            formulas.append(line)
        if len(formulas) >= 10:
            break
    return formulas


def detect_headings(text: str) -> list[str]:
    headings = []
    for line in text.splitlines():
        s = line.strip()
        normalized = re.sub(r"[^a-z0-9]+", "", s.lower())
        noise = (
            not normalized
            or normalized in {"the", "tech", "ech", "srm", "computing", "original", "lab"}
            or PDF_BOILERPLATE.search(s)
            or re.fullmatch(r"(?:pg)?\d+(?:/\d+)?", normalized)
            or len(re.findall(r"[a-z]", normalized)) < 4
        )
        if not noise and 4 <= len(s) <= 90 and not s.endswith(".") and (
            s.istitle() or s.isupper() or re.match(r"^(chapter|unit|module|section|part|\d+(\.\d+)*)\b", s, re.I)
        ):
            headings.append(s)
        if len(headings) >= 15:
            break
    return headings


def run_ocr_on_bytes(img_bytes: bytes, ocr_engine) -> str:
    if ocr_engine is None:
        return ""
    try:
        result, _ = ocr_engine(img_bytes)
        if not result:
            return ""
        return "\n".join(item[1] for item in result if len(item) >= 2)
    except Exception:
        return ""


def get_ocr_engine():
    try:
        from rapidocr_onnxruntime import RapidOCR
        return RapidOCR()
    except Exception:
        return None


PDF_BOILERPLATE = re.compile(
    r"(?:thehelpers\.tech|study resources for every semester|original\s+.*respective owners|^\d+\s*/\s*\d+$)",
    re.IGNORECASE,
)


def meaningful_pdf_text(text: str) -> str:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    body = [line for line in lines if not PDF_BOILERPLATE.search(line)]
    return "\n".join(body)


def extract_pdf(path: str):
    import fitz  # PyMuPDF

    doc = fitz.open(path)
    pages = []
    all_headings = []
    ocr_engine = None
    ocr_engine_checked = False
    ocr_pages = 0

    for i, page in enumerate(doc):
        text = page.get_text("text").strip()
        has_ocr = False

        # Scan-like PDFs may have a selectable footer over a page image. Judge
        # the body after removing recurring headers and watermarks, not raw length.
        if len(meaningful_pdf_text(text)) < 80:
            if not ocr_engine_checked:
                ocr_engine = get_ocr_engine()
                ocr_engine_checked = True
            if ocr_engine is not None:
                pix = page.get_pixmap(dpi=105, alpha=False)
                ocr_text = run_ocr_on_bytes(pix.tobytes("png"), ocr_engine).strip()
                if ocr_text:
                    text = f"{ocr_text}\n{text}".strip()
                    has_ocr = True
                    ocr_pages += 1

        headings = detect_headings(text)
        all_headings.extend(headings)
        pages.append({
            "page": i + 1,
            "text": text,
            "headings": headings,
            "has_ocr": has_ocr,
            "formulas": detect_formulas(text),
        })

    readable_pages = sum(len(meaningful_pdf_text(page["text"])) >= 80 for page in pages)
    if doc.page_count and readable_pages == 0:
        raise ValueError(
            "No readable page content was found. This PDF appears to be scanned; install rapidocr-onnxruntime and retry."
        )

    heading_counts = Counter(re.sub(r"[^a-z0-9]+", "", heading.lower()) for heading in all_headings)
    repeated_threshold = max(4, int(len(pages) * 0.15))
    unique_headings = []
    for heading in all_headings:
        normalized = re.sub(r"[^a-z0-9]+", "", heading.lower())
        if heading_counts[normalized] < repeated_threshold and heading not in unique_headings:
            unique_headings.append(heading)

    return {
        "page_count": len(doc),
        "pages": pages,
        "headings": unique_headings[:120],
        "topics": unique_headings[:80],
        "metadata": {**{k: str(v) for k, v in (doc.metadata or {}).items() if v}, "ocr_pages": str(ocr_pages)},
    }


def extract_pptx(path: str):
    from pptx import Presentation

    prs = Presentation(path)
    pages = []
    all_headings = []

    for i, slide in enumerate(prs.slides):
        texts = []
        slide_headings = []
        if slide.shapes.title and slide.shapes.title.text:
            title = slide.shapes.title.text.strip()
            slide_headings.append(title)
            all_headings.append(title)
            texts.append(title)

        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text:
                t = shape.text.strip()
                if t and t not in texts:
                    texts.append(t)

        if slide.has_notes_slide and slide.notes_slide.notes_text_frame:
            notes = slide.notes_slide.notes_text_frame.text.strip()
            if notes:
                texts.append(f"[Speaker Notes] {notes}")

        full_text = "\n".join(texts)
        pages.append({
            "page": i + 1,
            "text": full_text,
            "headings": slide_headings or detect_headings(full_text),
            "has_ocr": False,
            "formulas": detect_formulas(full_text),
        })

    return {
        "page_count": len(prs.slides),
        "pages": pages,
        "headings": list(dict.fromkeys(all_headings))[:50],
        "topics": list(dict.fromkeys(all_headings))[:20],
        "metadata": {"format": "pptx"},
    }


def extract_docx(path: str):
    from docx import Document

    doc = Document(path)
    pages = []
    all_headings = []
    current_chunk = []
    chunk_headings = []
    page_num = 1

    for para in doc.paragraphs:
        text = para.text.strip()
        if not text:
            continue
        style_name = (para.style.name or "").lower() if para.style else ""
        if "heading" in style_name:
            all_headings.append(text)
            chunk_headings.append(text)
        current_chunk.append(text)
        if sum(len(x) for x in current_chunk) >= 1800:
            joined = "\n".join(current_chunk)
            pages.append({
                "page": page_num,
                "text": joined,
                "headings": chunk_headings,
                "has_ocr": False,
                "formulas": detect_formulas(joined),
            })
            page_num += 1
            current_chunk = []
            chunk_headings = []

    if current_chunk:
        joined = "\n".join(current_chunk)
        pages.append({
            "page": page_num,
            "text": joined,
            "headings": chunk_headings,
            "has_ocr": False,
            "formulas": detect_formulas(joined),
        })

    return {
        "page_count": len(pages) or 1,
        "pages": pages,
        "headings": list(dict.fromkeys(all_headings))[:50],
        "topics": list(dict.fromkeys(all_headings))[:20],
        "metadata": {"format": "docx"},
    }


def extract_epub(path: str):
    import ebooklib
    from ebooklib import epub
    from bs4 import BeautifulSoup

    book = epub.read_epub(path)
    pages = []
    all_headings = []
    idx = 1

    for item in book.get_items():
        if item.get_type() == ebooklib.ITEM_DOCUMENT:
            soup = BeautifulSoup(item.get_content(), "html.parser")
            text = soup.get_text("\n", strip=True)
            if len(text) < 30:
                continue
            headings = [h.get_text(strip=True) for h in soup.find_all(["h1", "h2", "h3"]) if h.get_text(strip=True)]
            all_headings.extend(headings)
            pages.append({
                "page": idx,
                "text": text,
                "headings": headings or detect_headings(text),
                "has_ocr": False,
                "formulas": detect_formulas(text),
            })
            idx += 1

    return {
        "page_count": len(pages) or 1,
        "pages": pages,
        "headings": list(dict.fromkeys(all_headings))[:50],
        "topics": list(dict.fromkeys(all_headings))[:20],
        "metadata": {"format": "epub"},
    }


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: extract_document.py <path> <file_type>"}))
        sys.exit(1)

    file_path = sys.argv[1]
    file_type = sys.argv[2].lower()

    if not os.path.exists(file_path):
        print(json.dumps({"error": f"File not found: {file_path}"}))
        sys.exit(1)

    try:
        if file_type == "pdf":
            result = extract_pdf(file_path)
        elif file_type in ("pptx", "ppt"):
            result = extract_pptx(file_path)
        elif file_type == "docx":
            result = extract_docx(file_path)
        elif file_type == "epub":
            result = extract_epub(file_path)
        else:
            raise ValueError(f"Unsupported file type: {file_type}")

        print(json.dumps(result, ensure_ascii=True))
    except Exception as exc:
        print(json.dumps({"error": str(exc)}, ensure_ascii=True))
        sys.exit(1)


if __name__ == "__main__":
    main()
