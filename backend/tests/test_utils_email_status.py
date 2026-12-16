from email_agent.constants.enums import DraftStatus, EmailStatus, RunStatus
from email_agent.utils.email_status import effective_status


def test_override_wins() -> None:
    assert (
        effective_status(EmailStatus.REJECTED, RunStatus.FAILED, DraftStatus.PENDING)
        is EmailStatus.REJECTED
    )


def test_draft_status_maps_first() -> None:
    assert effective_status(None, RunStatus.COMPLETED, DraftStatus.PENDING) is (
        EmailStatus.AWAITING_REVIEW
    )
    assert effective_status(None, None, DraftStatus.EDITED) is EmailStatus.APPROVED
    assert effective_status(None, None, DraftStatus.REJECTED) is EmailStatus.REJECTED


def test_run_status_maps_when_no_draft() -> None:
    assert effective_status(None, RunStatus.ESCALATED, None) is EmailStatus.ESCALATED
    assert effective_status(None, RunStatus.QUEUED, None) is EmailStatus.PROCESSING
    assert effective_status(None, RunStatus.FAILED, None) is EmailStatus.FAILED


def test_nothing_known_is_none() -> None:
    assert effective_status(None, None, None) is None
