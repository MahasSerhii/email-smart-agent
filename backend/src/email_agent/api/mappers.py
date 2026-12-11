from email_agent.api.schemas.actions import CommentView
from email_agent.api.schemas.email import (
    AttachmentView,
    AuditEntry,
    DraftView,
    EmailDetail,
    EmailDetailHead,
    EmailSummary,
    RunStepView,
    RunView,
)
from email_agent.api.schemas.labels import LabelView
from email_agent.api.schemas.mailboxes import ConnectionView, MailboxView
from email_agent.api.schemas.outbox import MetaResponse, OutboxItem, ReviewResult
from email_agent.api.schemas.overview import (
    CategoryCount,
    MailboxCountView,
    OverviewView,
    UrgencyCount,
)
from email_agent.api.schemas.scenarios import ScenarioView
from email_agent.api.schemas.templates import TemplateView
from email_agent.api.schemas.usage import (
    UsageByKind,
    UsageByModel,
    UsageDay,
    UsageSummary,
    UsageTotals,
)
from email_agent.constants.limits import ATTACHMENT_PREVIEW_CHARS
from email_agent.models.domain import (
    AttachmentRow,
    CommentRow,
    ConnectionRow,
    DraftRow,
    EmailRow,
    LabelRow,
    MailboxRow,
    OutboxRow,
    RunRow,
    ScenarioRow,
    StepRow,
    TemplateRow,
)
from email_agent.services.drafts_service import ReviewOutcome
from email_agent.services.emails_service import EmailDetailData
from email_agent.services.meta_service import Meta
from email_agent.services.overview_service import Overview
from email_agent.services.usage_service import Totals, UsageSummaryData
from email_agent.utils.text_util import truncate


def to_email_summary(email: EmailRow) -> EmailSummary:
    return EmailSummary.model_validate(email, from_attributes=True)


def to_attachment_view(row: AttachmentRow) -> AttachmentView:
    return AttachmentView(
        id=row.id,
        filename=row.filename,
        kind=row.kind,
        content_type=row.content_type,
        size_bytes=row.size_bytes,
        preview=truncate(row.extracted_text, ATTACHMENT_PREVIEW_CHARS),
        created_at=row.created_at,
    )


def to_draft_view(draft: DraftRow) -> DraftView:
    return DraftView.model_validate(draft, from_attributes=True)


def to_outbox_item(row: OutboxRow) -> OutboxItem:
    return OutboxItem.model_validate(row, from_attributes=True)


def _run_view(run: RunRow, steps: list[StepRow]) -> RunView:
    return RunView(
        id=run.id,
        status=run.status,
        tone=run.tone,
        instruction=run.instruction,
        reference_urls=run.reference_urls,
        total_tokens=run.total_tokens,
        cost_usd=run.cost_usd,
        error=run.error,
        steps=[RunStepView.model_validate(step, from_attributes=True) for step in steps],
    )


def to_email_detail(data: EmailDetailData) -> EmailDetail:
    summary = to_email_summary(data.email).model_dump()
    summary["run_status"] = data.run.status if data.run else None
    summary["draft_status"] = data.draft.status if data.draft else None
    return EmailDetail(
        email=EmailDetailHead(**summary, body=data.email.body),
        run=_run_view(data.run, data.steps) if data.run else None,
        draft=to_draft_view(data.draft) if data.draft else None,
        audit=[AuditEntry.model_validate(row, from_attributes=True) for row in data.audit],
        attachments=[to_attachment_view(row) for row in data.attachments],
    )


def to_review_result(outcome: ReviewOutcome) -> ReviewResult:
    return ReviewResult(
        draft=to_draft_view(outcome.draft),
        outbox=to_outbox_item(outcome.outbox) if outcome.outbox else None,
    )


def to_meta(meta: Meta) -> MetaResponse:
    return MetaResponse(
        model=meta.model,
        sending_enabled=meta.sending_enabled,
        instruction_max_length=meta.instruction_max_length,
        tone_guide_max_length=meta.tone_guide_max_length,
        name_max_length=meta.name_max_length,
        max_templates_per_kind=meta.max_templates_per_kind,
        max_mailboxes=meta.max_mailboxes,
        draft_max_length=meta.draft_max_length,
        max_email_chars=meta.max_email_chars,
        max_emails=meta.max_emails,
        demo_email_count=meta.demo_email_count,
        server_mailbox_available=meta.server_mailbox_available,
    )


def _totals(total: Totals) -> UsageTotals:
    return UsageTotals(
        calls=total.calls,
        tokens_in=total.tokens_in,
        tokens_out=total.tokens_out,
        cost_usd=total.cost_usd,
    )


def to_usage_summary(data: UsageSummaryData) -> UsageSummary:
    return UsageSummary(
        today=_totals(data.today),
        month=_totals(data.month),
        month_by_kind=[
            UsageByKind.model_validate(row, from_attributes=True) for row in data.month_by_kind
        ],
        month_by_model=[
            UsageByModel.model_validate(row, from_attributes=True) for row in data.month_by_model
        ],
        daily=[UsageDay.model_validate(row, from_attributes=True) for row in data.daily],
        monthly_budget_usd=data.monthly_budget_usd,
    )


def to_template_view(row: TemplateRow) -> TemplateView:
    return TemplateView.model_validate(row, from_attributes=True)


def to_connection_view(row: ConnectionRow) -> ConnectionView:
    return ConnectionView.model_validate(row, from_attributes=True)


def to_mailbox_view(row: MailboxRow, connection: ConnectionRow | None = None) -> MailboxView:
    return MailboxView(
        id=row.id,
        name=row.name,
        enabled=row.enabled,
        connection=to_connection_view(connection) if connection else None,
    )


def to_overview_view(data: Overview) -> OverviewView:
    return OverviewView(
        total=data.total,
        awaiting_review=data.awaiting_review,
        approved=data.approved,
        rejected=data.rejected,
        escalated=data.escalated,
        processing=data.processing,
        failed=data.failed,
        starred=data.starred,
        spam=data.spam,
        trashed=data.trashed,
        by_category=[CategoryCount(category=k, count=v) for k, v in data.by_category.items()],
        by_urgency=[UrgencyCount(urgency=k, count=v) for k, v in data.by_urgency.items()],
        by_mailbox=[
            MailboxCountView.model_validate(item, from_attributes=True) for item in data.by_mailbox
        ],
    )


def to_label_view(row: LabelRow) -> LabelView:
    return LabelView.model_validate(row, from_attributes=True)


def to_comment_view(row: CommentRow) -> CommentView:
    return CommentView.model_validate(row, from_attributes=True)


def to_scenario_view(row: ScenarioRow) -> ScenarioView:
    return ScenarioView(
        id=row.id,
        name=row.name,
        kind=row.kind,
        enabled=row.enabled,
        url=row.url,
        auth_header=row.auth_header,
        has_secret=row.auth_secret_enc is not None,
        categories=row.categories,
        urgencies=row.urgencies,
        languages=row.languages,
        mailbox_id=row.mailbox_id,
        keyword=row.keyword,
    )
