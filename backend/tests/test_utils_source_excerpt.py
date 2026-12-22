from email_agent.utils.source_excerpt import relevant_excerpt

INTRO = "Intro line about the company."
PROJECTS = "Projects: firealarm.cz mobile app for fans, role front-end developer."
FILLER = "\n".join(
    f"Filler sentence number {index} about nothing in particular." for index in range(120)
)
TEXT = f"{INTRO}\n{FILLER}\n{PROJECTS}\n{FILLER}"


def test_a_short_text_is_returned_whole() -> None:
    assert relevant_excerpt("short text", ["short"], 100) == "short text"


def test_the_chunk_that_matches_the_email_is_kept_from_a_long_text() -> None:
    excerpt = relevant_excerpt(TEXT, ["firealarm"], 1500)
    assert "firealarm.cz" in excerpt
    assert INTRO in excerpt
    assert len(excerpt) <= 1500


def test_without_a_match_the_start_of_the_text_is_kept() -> None:
    excerpt = relevant_excerpt(TEXT, ["zzzz"], 1500)
    assert excerpt.startswith(INTRO)
    assert len(excerpt) <= 1500
