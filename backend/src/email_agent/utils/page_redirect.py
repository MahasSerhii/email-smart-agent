import re
from urllib.parse import urljoin

META_REFRESH = re.compile(
    r"""<meta[^>]+http-equiv\s*=\s*["']?refresh["']?[^>]*content\s*=\s*["'][^"']*?url\s*=\s*['"]?([^"'>\s]+)""",
    re.IGNORECASE,
)
META_REFRESH_REVERSED = re.compile(
    r"""<meta[^>]+content\s*=\s*["'][^"']*?url\s*=\s*['"]?([^"'>\s]+)[^>]*http-equiv\s*=\s*["']?refresh""",
    re.IGNORECASE,
)
SCRIPT_REDIRECT = re.compile(
    r"""(?:window\.|document\.|top\.|self\.)?location(?:\.href)?\s*(?:=|\.replace\(|\.assign\()\s*["']([^"']+)["']""",
    re.IGNORECASE,
)
MAX_STUB_CHARS = 2000


def redirect_target(html: str, base_url: str) -> str | None:
    if len(html) > MAX_STUB_CHARS:
        return None
    for pattern in (META_REFRESH, META_REFRESH_REVERSED, SCRIPT_REDIRECT):
        match = pattern.search(html)
        if match:
            target = urljoin(base_url, match.group(1).strip())
            return target if target != base_url else None
    return None
