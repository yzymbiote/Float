"""Polite HTTP: one shared rate limit, retries with backoff, a clear error when SEC refuses us."""
import json
import time
import urllib.error
import urllib.request

_last = [0.0]


class Refused(RuntimeError):
    """The server refused the request (for SEC: usually a missing or rejected User-Agent)."""


def get(url, user_agent, per_second=5, tries=4, timeout=60):
    for attempt in range(tries):
        wait = 1 / per_second - (time.monotonic() - _last[0])
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.monotonic()
        req = urllib.request.Request(url, headers={"User-Agent": user_agent, "Accept-Encoding": "identity"})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code == 403:
                raise Refused(f"{url} refused (403). Check SEC_USER_AGENT includes a contact email.") from e
            if e.code in (429, 500, 502, 503, 504) and attempt < tries - 1:
                time.sleep(2 * (attempt + 1) ** 2)
                continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if attempt < tries - 1:
                time.sleep(2 * (attempt + 1) ** 2)
                continue
            raise
    return None


def get_json(url, user_agent, **kw):
    raw = get(url, user_agent, **kw)
    return None if raw is None else json.loads(raw)
