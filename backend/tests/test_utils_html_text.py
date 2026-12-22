from email_agent.utils.html_text import html_to_text

PAGE = """<html><head><title>Returns &amp; refunds</title><style>p{color:red}</style></head>
<body><nav>Home | Shop</nav><h1>Returns</h1><script>alert(1)</script>
<p>You can return items   within <b>30 days</b>.</p><ul><li>Keep the receipt</li><li>Use the label</li></ul>
<footer>Copyright</footer></body></html>"""


def test_title_and_text_are_extracted_without_chrome() -> None:
    title, text = html_to_text(PAGE)
    assert title == "Returns & refunds"
    assert "within 30 days" in text
    assert "Keep the receipt" in text
    assert "alert" not in text
    assert "Home | Shop" not in text
    assert "Copyright" not in text
    assert "color:red" not in text


def test_blocks_become_lines() -> None:
    _, text = html_to_text("<p>One</p><p>Two</p>")
    assert text.split("\n") == ["One", "Two"]


def test_plain_fragment_and_empty_input() -> None:
    assert html_to_text("just words") == ("", "just words")
    assert html_to_text("") == ("", "")


def test_long_title_is_cut() -> None:
    title, _ = html_to_text(f"<title>{'x' * 500}</title>")
    assert len(title) == 120


def test_links_keep_their_address_next_to_the_text() -> None:
    html = (
        '<p><a href="/cv.pdf">Download CV</a> and <a href="#top">Top</a> '
        '<a href="https://github.com/x">GitHub</a> <a href="javascript:void(0)">Menu</a></p>'
    )
    _, text = html_to_text(html, "https://example.com/")
    assert "Download CV (https://example.com/cv.pdf)" in text
    assert "GitHub (https://github.com/x)" in text
    assert "Top (" not in text
    assert "Menu (" not in text


def test_links_in_the_menu_and_footer_are_listed_at_the_end() -> None:
    html = (
        '<nav><a href="/blog">Blog</a></nav><p>Hello</p>'
        '<footer><a href="https://www.linkedin.com/in/x/" aria-label="LinkedIn"><svg></svg></a>'
        '<a href="https://github.com/x">GitHub</a><a href="/blog">Blog again</a></footer>'
    )
    _, text = html_to_text(html, "https://example.com/")
    assert text.startswith("Hello")
    assert "Links:" in text
    assert "- LinkedIn: https://www.linkedin.com/in/x/" in text
    assert "- GitHub: https://github.com/x" in text
    assert text.count("https://example.com/blog") == 1
