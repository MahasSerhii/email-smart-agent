from email_agent.constants.enums import DraftStatus, EmailStatus, RunStatus

DRAFT_STATUSES: dict[DraftStatus, EmailStatus] = {
    DraftStatus.PENDING: EmailStatus.AWAITING_REVIEW,
    DraftStatus.APPROVED: EmailStatus.APPROVED,
    DraftStatus.EDITED: EmailStatus.APPROVED,
    DraftStatus.REJECTED: EmailStatus.REJECTED,
}
RUN_STATUSES: dict[RunStatus, EmailStatus] = {
    RunStatus.ESCALATED: EmailStatus.ESCALATED,
    RunStatus.QUEUED: EmailStatus.PROCESSING,
    RunStatus.RUNNING: EmailStatus.PROCESSING,
    RunStatus.FAILED: EmailStatus.FAILED,
}


def effective_status(
    override: EmailStatus | None,
    run_status: RunStatus | None,
    draft_status: DraftStatus | None,
) -> EmailStatus | None:
    if override is not None:
        return override
    if draft_status is not None and draft_status in DRAFT_STATUSES:
        return DRAFT_STATUSES[draft_status]
    if run_status is not None:
        return RUN_STATUSES.get(run_status)
    return None
