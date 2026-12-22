from datetime import UTC, datetime
from pathlib import Path

from email_agent.utils.demo_pack import count_demo_emails, load_demo_pack, render_demo_text


def _folder(tmp_path: Path) -> str:
    (tmp_path / "emails").mkdir()
    (tmp_path / "data").mkdir()
    (tmp_path / "emails" / "b.eml").write_text("From: b\n\nB")
    (tmp_path / "emails" / "a.eml").write_text("From: a\n\nA")
    (tmp_path / "data" / "orders.csv").write_text("id\n1")
    (tmp_path / "data" / "notes.pdf").write_text("ignored")
    return str(tmp_path)


def test_emails_are_read_in_file_name_order(tmp_path: Path) -> None:
    pack = load_demo_pack(_folder(tmp_path))
    assert [text[-1] for text in pack.emails] == ["A", "B"]


def test_only_data_files_with_known_endings_are_read(tmp_path: Path) -> None:
    pack = load_demo_pack(_folder(tmp_path))
    assert [item.name for item in pack.data] == ["orders.csv"]


def test_emails_are_counted(tmp_path: Path) -> None:
    assert count_demo_emails(_folder(tmp_path)) == 2


def test_the_shipped_demo_pack_is_complete() -> None:
    pack = load_demo_pack(str(Path(__file__).resolve().parents[1] / "demo"))
    assert len(pack.emails) == 12
    assert {item.name for item in pack.data} == {"orders.csv", "items.md", "website.md"}


def test_relative_dates_are_filled_from_the_given_moment() -> None:
    now = datetime(2026, 12, 18, 12, 0, tzinfo=UTC)
    text = "{{date:-8}} | {{work:3}} | {{rfc:-4}}"
    assert (
        render_demo_text(text, now) == "2026-12-10 | 2026-12-23 | Fri, 18 Dec 2026 08:00:00 +0000"
    )


def test_working_days_skip_the_weekend() -> None:
    friday = datetime(2026, 12, 18, 12, 0, tzinfo=UTC)
    assert render_demo_text("{{work:1}}", friday) == "2026-12-21"
