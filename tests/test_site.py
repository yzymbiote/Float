"""Checks for the static site (one page, site/index.html): every local file it loads exists."""
import re
from pathlib import Path

SITE = Path(__file__).resolve().parents[1] / "site"
HTML = (SITE / "index.html").read_text()


def test_referenced_files_exist():
    refs = re.findall(r"fetch\('([^']+)'", HTML)
    refs += re.findall(r"'(img/[^']+)'", HTML)
    assert "data/ranking.json" in refs and "assets/heart.b64.txt" in refs
    for ref in refs:
        assert (SITE / ref).is_file(), ref


def test_only_allowed_outside_scripts():
    for src in re.findall(r'<script[^>]+src="([^"]+)"', HTML):
        assert src.startswith("https://cdnjs.cloudflare.com/"), src
