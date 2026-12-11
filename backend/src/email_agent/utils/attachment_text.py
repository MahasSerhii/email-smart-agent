import io
from dataclasses import dataclass
from pathlib import PurePath

from docx import Document
from pypdf import PdfReader

from email_agent.constants.enums import AttachmentKind
from email_agent.constants.limits import (
    ATTACHMENT_TEXT_MAX_CHARS,
    DOCX_EXTENSION,
    IMAGE_SIGNATURES,
    IMAGE_TYPES,
    PDF_EXTENSION,
    PDF_MAX_PAGES,
    PDF_SIGNATURE,
    TEXT_EXTENSIONS,
    ZIP_SIGNATURE,
)
from email_agent.exceptions import AttachmentUnreadableError, AttachmentUnsupportedError
from email_agent.utils.text_util import truncate

TEXT_TYPE = "text/plain"
PDF_TYPE = "application/pdf"
DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
WEBP_MARKER = b"WEBP"
WEBP_MARKER_START = 8
WEBP_MARKER_END = 12


@dataclass(frozen=True)
class AttachmentFile:
    kind: AttachmentKind
    content_type: str


def extension_of(filename: str) -> str:
    return PurePath(filename).suffix.lower()


def classify_attachment(filename: str, data: bytes) -> AttachmentFile:
    extension = extension_of(filename)
    if extension in TEXT_EXTENSIONS:
        return AttachmentFile(AttachmentKind.TEXT, TEXT_TYPE)
    if extension == PDF_EXTENSION and data.startswith(PDF_SIGNATURE):
        return AttachmentFile(AttachmentKind.TEXT, PDF_TYPE)
    if extension == DOCX_EXTENSION and data.startswith(ZIP_SIGNATURE):
        return AttachmentFile(AttachmentKind.TEXT, DOCX_TYPE)
    image_type = IMAGE_TYPES.get(extension)
    if image_type and _has_image_signature(image_type, data):
        return AttachmentFile(AttachmentKind.IMAGE, image_type)
    raise AttachmentUnsupportedError(filename)


def _has_image_signature(content_type: str, data: bytes) -> bool:
    if not any(data.startswith(signature) for signature in IMAGE_SIGNATURES[content_type]):
        return False
    if content_type == "image/webp":
        return data[WEBP_MARKER_START:WEBP_MARKER_END] == WEBP_MARKER
    return True


def extract_text(filename: str, data: bytes, file: AttachmentFile) -> str:
    try:
        text = _read(file.content_type, data)
    except AttachmentUnreadableError:
        raise
    except Exception as error:
        raise AttachmentUnreadableError(filename) from error
    return truncate(_tidy(text), ATTACHMENT_TEXT_MAX_CHARS)


def _read(content_type: str, data: bytes) -> str:
    if content_type == PDF_TYPE:
        reader = PdfReader(io.BytesIO(data))
        return "\n\n".join(page.extract_text() or "" for page in reader.pages[:PDF_MAX_PAGES])
    if content_type == DOCX_TYPE:
        document = Document(io.BytesIO(data))
        paragraphs = [paragraph.text for paragraph in document.paragraphs]
        cells = [cell.text for table in document.tables for row in table.rows for cell in row.cells]
        return "\n".join([*paragraphs, *cells])
    return data.decode("utf-8", errors="replace")


def _tidy(text: str) -> str:
    lines = [line.rstrip() for line in text.replace("\r\n", "\n").split("\n")]
    return "\n".join(lines).strip()
