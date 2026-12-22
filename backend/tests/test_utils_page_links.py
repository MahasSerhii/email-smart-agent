from email_agent.utils.page_links import same_site_links

BASE = "https://example.com/"
HTML = (
    '<a href="/#projects">p</a><a href="/blog">b</a><a href="/blog?x=1">b2</a>'
    '<a href="/cv.pdf">cv</a><a href="https://other.com/x">o</a><a href="mailto:a@b.c">m</a>'
    '<a href="volunteering#top">v</a><a href="/">home</a>'
)


def test_only_distinct_pages_of_the_same_site_are_returned() -> None:
    assert same_site_links(HTML, BASE, 10) == (
        "https://example.com/blog",
        "https://example.com/volunteering",
    )


def test_the_limit_caps_the_list() -> None:
    assert same_site_links(HTML, BASE, 1) == ("https://example.com/blog",)


def test_a_page_without_links_gives_an_empty_tuple() -> None:
    assert same_site_links("<p>text</p>", BASE, 5) == ()
