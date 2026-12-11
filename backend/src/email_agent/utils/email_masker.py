from email_agent.models.domain import AttachmentRow, EmailRow
from email_agent.utils.pii_masker import mask_pii
from email_agent.utils.prompt_builder import MaskedAttachment, MaskedEmail


def mask_email(
    email: EmailRow, files: list[AttachmentRow], *, enabled: bool
) -> tuple[MaskedEmail, int]:
    if not enabled:
        attachments = tuple(MaskedAttachment(f.filename, f.kind, f.extracted_text) for f in files)
        return MaskedEmail(email.sender, email.subject, email.body, attachments), 0
    parts = [mask_pii(value) for value in (email.sender, email.subject, email.body)]
    file_parts = [mask_pii(file.extracted_text) for file in files]
    count = sum(part.total for part in [*parts, *file_parts])
    attachments = tuple(
        MaskedAttachment(file.filename, file.kind, part.text)
        for file, part in zip(files, file_parts, strict=True)
    )
    return MaskedEmail(parts[0].text, parts[1].text, parts[2].text, attachments), count
