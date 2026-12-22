from email_agent.utils.keyword_scoring import query_stems, score_chunks, stem

CHUNKS = [
    "Projects: firealarm.cz mobile app, role front-end developer.",
    "Contact: write an email to book a meeting about hosting.",
    "Services: websites, hosting and maintenance for small companies.",
]


def test_long_words_are_cut_to_a_stem() -> None:
    assert stem("projects") == stem("project")
    assert stem("cat") == "cat"


def test_query_stems_drop_filler_words_and_duplicates() -> None:
    assert query_stems("What are the projects, the projects of Serhii?") == ["proje", "serhi"]


def test_non_latin_words_are_kept() -> None:
    assert "проєк" in query_stems("Які проєкти ви робили?")


def test_the_passage_with_the_matching_words_is_relevant() -> None:
    scores = score_chunks(CHUNKS, query_stems("Which projects use a mobile app?"))
    assert scores[0].relevant
    assert not scores[1].relevant
    assert not scores[2].relevant


def test_one_shared_word_is_not_enough() -> None:
    scores = score_chunks(CHUNKS, query_stems("Do you build blockchain hosting?"))
    assert not any(item.relevant for item in scores)


def test_words_missing_from_every_passage_lower_the_coverage() -> None:
    near = score_chunks(CHUNKS, query_stems("firealarm mobile app"))[0]
    far = score_chunks(CHUNKS, query_stems("firealarm mobile app rust blockchain audit pricing"))[0]
    assert far.coverage < near.coverage


def test_no_query_words_give_no_match() -> None:
    assert not any(item.relevant for item in score_chunks(CHUNKS, []))


def test_two_letter_technical_words_are_kept_and_two_letter_filler_is_not() -> None:
    stems = query_stems("Is the AI of the CV to be seen?")
    assert "ai" in stems
    assert "cv" in stems
    assert "is" not in stems
    assert "of" not in stems
