from email_agent.utils.chunker import chunk_source, chunk_text

PARAGRAPH = "Sentence about the project and its stack. " * 8


def test_short_text_is_one_chunk() -> None:
    assert chunk_text("Hello world.", 900, 150) == ["Hello world."]


def test_long_text_is_split_into_chunks_within_the_size() -> None:
    text = "\n\n".join(PARAGRAPH for _ in range(12))
    chunks = chunk_text(text, 900, 150)
    assert len(chunks) > 2
    assert all(len(chunk) <= 900 for chunk in chunks)


def test_a_chunk_starts_with_the_end_of_the_previous_one() -> None:
    text = "\n\n".join(f"Block {index} " + "word " * 60 for index in range(8))
    chunks = chunk_text(text, 400, 100)
    assert chunks[1].split("\n\n")[0] in chunks[0]


def test_a_heading_starts_a_new_block() -> None:
    chunks = chunk_text("Intro line\n# Projects\nfirealarm.cz", 25, 0)
    assert chunks == ["Intro line", "# Projects\nfirealarm.cz"]


def test_a_very_long_word_run_is_cut_by_size() -> None:
    chunks = chunk_text("x" * 2500, 900, 0)
    assert [len(chunk) for chunk in chunks] == [900, 900, 700]


def test_a_general_table_is_split_by_rows_and_keeps_its_header() -> None:
    rows = "\n".join(f"item{index};{index * 10}" for index in range(200))
    chunks = chunk_source(f"product;price\n{rows}", 300, 0)
    assert len(chunks) > 3
    assert all(chunk.startswith("product;price") for chunk in chunks)


def test_a_table_with_customers_is_not_indexed() -> None:
    text = "order;customer;email\nORD-1001;Anna;anna@example.com\nORD-1002;Bob;bob@example.com"
    assert chunk_source(text) == []


def test_empty_text_has_no_chunks() -> None:
    assert chunk_source("   \n  ") == []
