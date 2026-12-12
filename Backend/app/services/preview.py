"""
In-app previews for Office files (.doc/.docx/.ppt/.pptx/.rtf/.odt/.odp).

Browsers can't display Office files, so each one is converted once and cached
next to the original:

  1. Microsoft Word / PowerPoint (via COM)  -> <file>.preview.pdf   exact layout
  2. Docling (fallback, no Office needed)   -> <file>.preview.html  readable text,
                                               headings, tables and images

Everything runs locally; nothing is sent to the internet.
"""

import logging
import threading
from pathlib import Path

log = logging.getLogger("curio.preview")

WORD_EXT = {".doc", ".docx", ".rtf", ".odt"}
SLIDES_EXT = {".ppt", ".pptx", ".odp"}
OFFICE_EXT = WORD_EXT | SLIDES_EXT

_lock = threading.Lock()  # Office automation must not run two conversions at once

_HTML_SHELL = """<!doctype html><html><head><meta charset="utf-8"><title>{title}</title>
<style>
 body{{font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;max-width:860px;margin:0 auto;padding:28px 24px;
      color:#1B1D4A;line-height:1.6;background:#fff}}
 h1,h2,h3{{line-height:1.3}} img{{max-width:100%;height:auto}}
 table{{border-collapse:collapse;margin:12px 0}} td,th{{border:1px solid #D5D9EA;padding:6px 10px}}
</style></head><body>{body}</body></html>"""


def needs_preview(path: str | Path) -> bool:
    return Path(path).suffix.lower() in OFFICE_EXT


def _pdf_target(src: Path) -> Path:
    return src.with_name(src.name + ".preview.pdf")


def _html_target(src: Path) -> Path:
    return src.with_name(src.name + ".preview.html")


def cached_preview(src: Path) -> Path | None:
    for target in (_pdf_target(src), _html_target(src)):
        if target.exists() and target.stat().st_size > 0:
            return target
    return None


def _office_to_pdf(src: Path, dst: Path) -> None:
    import pythoncom  # type: ignore
    import win32com.client  # type: ignore

    pythoncom.CoInitialize()
    try:
        if src.suffix.lower() in WORD_EXT:
            word = win32com.client.DispatchEx("Word.Application")
            word.Visible = False
            word.DisplayAlerts = 0
            try:
                doc = word.Documents.Open(str(src), ReadOnly=True, AddToRecentFiles=False, ConfirmConversions=False, Visible=False)
                try:
                    doc.ExportAsFixedFormat(str(dst), 17)  # wdExportFormatPDF
                finally:
                    doc.Close(False)
            finally:
                word.Quit()
        else:
            powerpoint = win32com.client.DispatchEx("PowerPoint.Application")
            try:
                pres = powerpoint.Presentations.Open(str(src), ReadOnly=True, Untitled=False, WithWindow=False)
                try:
                    pres.SaveAs(str(dst), 32)  # ppSaveAsPDF
                finally:
                    pres.Close()
            finally:
                powerpoint.Quit()
    finally:
        pythoncom.CoUninitialize()


def _docling_to_html(src: Path, dst: Path) -> None:
    from docling_core.types.doc import ImageRefMode  # type: ignore

    from .ingestion import _get_converter, _pipeline_lock

    with _pipeline_lock:  # Docling isn't thread-safe; share the upload pipeline's lock
        doc = _get_converter().convert(str(src)).document
    try:
        body = doc.export_to_html(image_mode=ImageRefMode.EMBEDDED)
    except TypeError:  # older docling-core without image_mode
        body = doc.export_to_html()
    if "<html" not in body.lower():
        body = _HTML_SHELL.format(title=src.stem, body=body)
    dst.write_text(body, encoding="utf-8")


def ensure_pdf(src: str | Path) -> Path | None:
    """The Office -> PDF preview only (no HTML fallback), or None if Office can't convert it.
    Used while processing an upload to find page numbers; safe to call under the
    ingestion pipeline lock (never touches Docling)."""
    src = Path(src)
    if not needs_preview(src) or not src.exists():
        return None
    pdf = _pdf_target(src)
    with _lock:
        if pdf.exists() and pdf.stat().st_size > 0:
            return pdf
        try:
            _office_to_pdf(src.resolve(), pdf.resolve())
            if pdf.exists() and pdf.stat().st_size > 0:
                return pdf
        except Exception:  # noqa: BLE001 - Office missing, file locked, COM error ...
            log.warning("Office conversion failed for %s", src.name, exc_info=True)
        pdf.unlink(missing_ok=True)
        return None


def ensure_preview(src: str | Path) -> Path | None:
    """Return a browser-viewable preview (PDF or HTML) for an Office file, creating it if needed.
    Returns None for files that don't need one or if every converter failed."""
    src = Path(src)
    if not needs_preview(src) or not src.exists():
        return None
    with _lock:
        existing = cached_preview(src)
        if existing:
            return existing
        pdf = _pdf_target(src)
        try:
            _office_to_pdf(src.resolve(), pdf.resolve())
            if pdf.exists() and pdf.stat().st_size > 0:
                return pdf
        except Exception:  # noqa: BLE001 - Office missing, file locked, COM error ...
            log.warning("Office conversion failed for %s; falling back to Docling HTML", src.name, exc_info=True)
            pdf.unlink(missing_ok=True)
        html = _html_target(src)
        try:
            _docling_to_html(src, html)
            return html
        except Exception:  # noqa: BLE001
            log.exception("Could not build a preview for %s", src.name)
            html.unlink(missing_ok=True)
            return None
