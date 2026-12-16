from email_agent.utils.thread_subject import normalize_subject


def test_subject_prefixes_are_ignored() -> None:
    assert normalize_subject("Re: RE: Fwd: Gloves  ") == "gloves"
    assert normalize_subject("Odp: Warranty") == "warranty"
