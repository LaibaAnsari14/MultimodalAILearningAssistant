"""
Page numbers for uploads whose extractor doesn't report pages (Word documents).

Docling reads .docx files as a flowing document, so its text has no page numbers
and tutor citations / flashcards couldn't name a page. Every Office upload is
also exported to PDF for the in-app viewer (services/preview.py); the text of
each block is located in that PDF, so a citation's page is exactly the page the
student sees when the citation opens the material.

If Office isn't available to export the PDF, pages are estimated from the amount
of text (about one printed page per WORDS_PER_PAGE words).
"""

import bisect
import logging
import re
from pathlib import Path

log = logging.getLogger("curio.pages")

WORDS_PER_PAGE = 450
SNIPPET = 40       # normalised characters searched for
MIN_SNIPPET = 12   # shorter texts (bullets, numbers) inherit the previous page

_NON_ALNUM = re.compile(r"[\W_]+", re.UNICODE)
DATA_IMAGE = re.compile(r"!\[[^\]]*\]\(data:[^)]*\)?|data:image/[^\s)]*")


def _norm(text: str) -> str:
    return _NON_ALNUM.sub("", DATA_IMAGE.sub(" ", text or "").lower())


class PdfText:
    """All page texts of a PDF joined into one normalised string, with page offsets."""

    def __init__(self, pdf: Path):
        import fitz  # PyMuPDF

        with fitz.open(str(pdf)) as doc:
            texts = [_norm(page.get_text()) for page in doc]
        self.page_count = len(texts)
        self.starts, parts, pos = [], [], 0
        for t in texts:
            self.starts.append(pos)
            parts.append(t)
            pos += len(t)
        self.text = "".join(parts)

    def page_at(self, offset: int) -> int:
        return bisect.bisect_right(self.starts, offset)  # 1-based

    def find(self, text: str, cursor: int, from_end: bool = False) -> int | None:
        """Offset of text's first (or last) SNIPPET characters at/after cursor, else anywhere."""
        n = _norm(text)
        if len(n) < MIN_SNIPPET:
            return None
        # Try the start (or end), then the middle: a table or figure at one end may not match.
        snippets = [n[-SNIPPET:]] if from_end else [n[:SNIPPET]]
        if len(n) > 3 * SNIPPET:
            snippets.append(n[len(n) // 2:len(n) // 2 + SNIPPET])
        for snippet in snippets:
            pos = self.text.find(snippet, cursor)
            if pos < 0:
                pos = self.text.find(snippet)
            if pos >= 0:
                return pos
        return None


def locate(texts: list[str], pdf: Path) -> tuple[list[tuple[int, int]], int]:
    """[(start_page, end_page)] for each text, in reading order, plus the PDF's page count.
    Texts that can't be found take the previous text's page."""
    doc = PdfText(pdf)
    out, cursor, last = [], 0, 1
    for text in texts:
        start = doc.find(text, cursor)
        if start is None:
            out.append((last, last))
            continue
        end = doc.find(text, start, from_end=True)
        start_page = doc.page_at(start)
        end_page = max(start_page, doc.page_at(end) if end is not None else start_page)
        out.append((start_page, end_page))
        cursor, last = (end if end is not None else start), end_page
    return out, doc.page_count


def estimate(texts: list[str]) -> tuple[list[tuple[int, int]], int]:
    """Fallback without a PDF: pages from the running word count."""
    out, words = [], 0
    for text in texts:
        start = words // WORDS_PER_PAGE + 1
        words += len((text or "").split())
        out.append((start, max(start, (words - 1) // WORDS_PER_PAGE + 1)))
    return out, (out[-1][1] if out else 1)


def page_ranges(texts: list[str], source_file: str | Path) -> tuple[list[tuple[int, int]], int]:
    """Page range of each text of an Office file: from its PDF export, else estimated."""
    from . import preview

    pdf = None
    try:
        pdf = preview.ensure_pdf(source_file)
    except Exception:  # noqa: BLE001
        log.exception("PDF export failed for %s", source_file)
    if pdf:
        try:
            return locate(texts, pdf)
        except Exception:  # noqa: BLE001
            log.exception("Couldn't read pages from %s", pdf)
    log.warning("No PDF export for %s; estimating page numbers", Path(source_file).name)
    return estimate(texts)


def needs_pages(blocks: list[dict]) -> bool:
    return bool(blocks) and not any(b.get("page") for b in blocks)
