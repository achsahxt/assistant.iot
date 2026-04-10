from __future__ import annotations

from io import BytesIO

from fastapi import UploadFile
from pypdf import PdfReader


ALLOWED_UPLOADS = {".txt", ".md", ".pdf"}
MAX_TEXT_CHARS = 20_000


def _file_extension(filename: str) -> str:
    if "." not in filename:
        return ""
    return f".{filename.rsplit('.', 1)[-1].lower()}"


async def extract_text_from_upload(file: UploadFile) -> str:
    ext = _file_extension(file.filename or "")
    if ext not in ALLOWED_UPLOADS:
        raise ValueError(f"Unsupported file type: {ext or 'unknown'}")

    content = await file.read()
    if ext in {".txt", ".md"}:
        return content.decode("utf-8", errors="ignore")[:MAX_TEXT_CHARS]

    reader = PdfReader(BytesIO(content))
    chunks: list[str] = []
    for page in reader.pages:
        chunks.append(page.extract_text() or "")
    return "\n".join(chunks)[:MAX_TEXT_CHARS]
