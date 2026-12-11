import io

import pytest
from docx import Document

from email_agent.constants.enums import AttachmentKind
from email_agent.exceptions import AttachmentUnreadableError, AttachmentUnsupportedError
from email_agent.utils.attachment_text import (
    DOCX_TYPE,
    PDF_TYPE,
    AttachmentFile,
    classify_attachment,
    extension_of,
    extract_text,
)

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 20
JPEG = b"\xff\xd8\xff\xe0" + b"0" * 20
WEBP = b"RIFF" + b"\x00" * 4 + b"WEBP" + b"0" * 20


def _pdf(text: str) -> bytes:
    stream = f"BT /F1 12 Tf 20 100 Td ({text}) Tj ET".encode()
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R "
        b"/Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    body = b"%PDF-1.4\n"
    offsets = []
    for number, content in enumerate(objects, start=1):
        offsets.append(len(body))
        body += f"{number} 0 obj\n".encode() + content + b"\nendobj\n"
    xref = len(body)
    body += f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode()
    for offset in offsets:
        body += f"{offset:010d} 00000 n \n".encode()
    body += (
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF".encode()
    )
    return body


def _docx(paragraph: str, cell: str) -> bytes:
    document = Document()
    document.add_paragraph(paragraph)
    table = document.add_table(rows=1, cols=1)
    table.rows[0].cells[0].text = cell
    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()


def test_extension_is_lowercase() -> None:
    assert extension_of("Report.PDF") == ".pdf"


def test_plain_text_is_read_and_tidied() -> None:
    data = b"Order ORD-1001   \r\n\r\nPlease check\r\n"
    file = classify_attachment("note.txt", data)
    assert file.kind is AttachmentKind.TEXT
    assert extract_text("note.txt", data, file) == "Order ORD-1001\n\nPlease check"


def test_pdf_text_is_extracted() -> None:
    data = _pdf("Invoice for order ORD-1001")
    file = classify_attachment("invoice.pdf", data)
    assert file.content_type == PDF_TYPE
    assert "ORD-1001" in extract_text("invoice.pdf", data, file)


def test_docx_paragraphs_and_tables_are_extracted() -> None:
    data = _docx("Complaint about the jacket", "Order ORD-1002")
    file = classify_attachment("letter.docx", data)
    assert file.content_type == DOCX_TYPE
    text = extract_text("letter.docx", data, file)
    assert "Complaint about the jacket" in text
    assert "ORD-1002" in text


@pytest.mark.parametrize(
    ("name", "data", "content_type"),
    [("a.png", PNG, "image/png"), ("a.JPG", JPEG, "image/jpeg"), ("a.webp", WEBP, "image/webp")],
)
def test_images_are_recognised_by_extension_and_signature(
    name: str, data: bytes, content_type: str
) -> None:
    file = classify_attachment(name, data)
    assert file == AttachmentFile(AttachmentKind.IMAGE, content_type)


@pytest.mark.parametrize(
    ("name", "data"),
    [
        ("a.exe", b"MZ"),
        ("a.png", b"not an image"),
        ("a.pdf", b"not a pdf"),
        ("a.docx", b"not a zip"),
        ("a.webp", b"RIFF" + b"\x00" * 4 + b"WAVE" + b"0" * 8),
    ],
)
def test_unknown_or_disguised_files_are_refused(name: str, data: bytes) -> None:
    with pytest.raises(AttachmentUnsupportedError):
        classify_attachment(name, data)


def test_broken_documents_are_reported_as_unreadable() -> None:
    file = AttachmentFile(AttachmentKind.TEXT, PDF_TYPE)
    with pytest.raises(AttachmentUnreadableError):
        extract_text("broken.pdf", b"%PDF-1.4 garbage", file)


def test_long_text_is_cut() -> None:
    data = ("word " * 10000).encode()
    file = classify_attachment("big.txt", data)
    assert len(extract_text("big.txt", data, file)) <= 20000
