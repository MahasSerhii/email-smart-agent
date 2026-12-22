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
from email_agent.api.schemas.models import ModelsView
from email_agent.api.schemas.outbox import MetaResponse, ReviewResult
from email_agent.api.schemas.outbox_item import OutboxItem
from email_agent.api.schemas.overview import (
    CategoryCount,
    LabelCountView,
    MailboxCountView,
    OverviewView,
    UrgencyCount,
)
from email_agent.api.schemas.priority import (
    PriorityLevelView,
    PriorityReasonView,
    PriorityRuleView,
    PrioritySettingsView,
    PriorityView,
)
from email_agent.api.schemas.scenarios import ScenarioView
from email_agent.api.schemas.sources import SourceDetailView, SourceUseView, SourceView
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
    RunRow,
    StepRow,
)
from email_agent.models.outbox import OutboxRow
from email_agent.models.priority import PriorityLevelRow, PriorityResult, PriorityRuleRow
from email_agent.models.scenario_row import ScenarioRow
from email_agent.models.sources import SourceDetailRow, SourceRow
from email_agent.models.templates import TemplateRow
from email_agent.services.drafts_service import ReviewOutcome
from email_agent.services.emails_service import EmailDetailData
from email_agent.services.meta_service import Meta
from email_agent.services.models_service import ModelOptions
from email_agent.services.overview_service import Overview
from email_agent.services.priority_service import PrioritySettings
from email_agent.services.usage_service import Totals, UsageSummaryData
from email_agent.utils.email_status import effective_status
from email_agent.utils.reply_source import reply_source
from email_agent.utils.source_usage import used_sources
from email_agent.utils.text_util import truncate


def to_email_summary(email: EmailRow) -> EmailSummary:
    summary = EmailSummary.model_validate(email, from_attributes=True)
    return summary.model_copy(
        update={
            "status": effective_status(email.status_override, email.run_status, email.draft_status)
        }
    )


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


def to_source_view(row: SourceRow) -> SourceView:
    return SourceView.model_validate(row, from_attributes=True)


def to_source_detail(row: SourceDetailRow) -> SourceDetailView:
    return SourceDetailView.model_validate(row, from_attributes=True)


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


def to_priority_rule(row: PriorityRuleRow) -> PriorityRuleView:
    return PriorityRuleView.model_validate(row, from_attributes=True)


def to_priority_level(row: PriorityLevelRow) -> PriorityLevelView:
    return PriorityLevelView.model_validate(row, from_attributes=True)


def to_priority_settings(settings: PrioritySettings) -> PrioritySettingsView:
    return PrioritySettingsView(
        rules=[to_priority_rule(row) for row in settings.rules],
        levels=[to_priority_level(row) for row in settings.levels],
    )


def to_priority_view(result: PriorityResult) -> PriorityView:
    return PriorityView(
        score=result.score,
        level=to_priority_level(result.level) if result.level else None,
        reasons=[
            PriorityReasonView(rule_id=item.rule_id, name=item.name, score=item.score)
            for item in result.reasons
        ],
    )


def to_email_detail(data: EmailDetailData, priority: PriorityResult) -> EmailDetail:
    summary = to_email_summary(data.email).model_dump()
    summary["run_status"] = data.run.status if data.run else None
    summary["draft_status"] = data.draft.status if data.draft else None
    summary["outbox_status"] = data.outbox.status if data.outbox else None
    summary["outbox_send_at"] = data.outbox.send_at if data.outbox else None
    summary["status"] = effective_status(
        data.email.status_override, summary["run_status"], summary["draft_status"]
    )
    return EmailDetail(
        email=EmailDetailHead(**summary, body=data.email.body),
        run=_run_view(data.run, data.steps) if data.run else None,
        draft=to_draft_view(data.draft) if data.draft else None,
        audit=[AuditEntry.model_validate(row, from_attributes=True) for row in data.audit],
        attachments=[to_attachment_view(row) for row in data.attachments],
        priority=to_priority_view(priority),
        outbox=to_outbox_item(data.outbox) if data.outbox else None,
        sources_used=[
            SourceUseView.model_validate(use, from_attributes=True)
            for use in used_sources(data.steps)
        ],
        reply_source=reply_source(data.steps) if data.draft else None,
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
        outbox=data.outbox,
        ignored=data.ignored,
        by_category=[CategoryCount(category=k, count=v) for k, v in data.by_category.items()],
        by_urgency=[UrgencyCount(urgency=k, count=v) for k, v in data.by_urgency.items()],
        by_mailbox=[
            MailboxCountView.model_validate(item, from_attributes=True) for item in data.by_mailbox
        ],
        by_label=[
            LabelCountView.model_validate(item, from_attributes=True) for item in data.by_label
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


def to_models_view(options: ModelOptions) -> ModelsView:
    return ModelsView(
        chat_model=options.chat,
        vision_model=options.vision,
        available=options.available,
        reachable=options.reachable,
        embedding_model=options.embedding,
        embedding_state=options.embedding_state,
    )
