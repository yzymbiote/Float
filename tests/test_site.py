"""Checks for the static site: files it references exist, and the story's text matches its numbers."""
import re
from pathlib import Path

SITE = Path(__file__).resolve().parents[1] / "site"
HTML = (SITE / "story.html").read_text()
JS = (SITE / "assets" / "story.js").read_text()


def test_referenced_files_exist():
    refs = re.findall(r'(?:src|href)="((?:assets|img)/[^"]+)"', HTML)
    refs += re.findall(r"'(img/[^']+)'", JS)
    assert refs, "no local files found"
    for ref in refs:
        assert (SITE / ref).is_file(), ref
    css = (SITE / "assets" / "style.css").read_text()
    for ref in re.findall(r"url\(\.\./([^)]+)\)", css):
        assert (SITE / ref).is_file(), ref


def test_story_text_matches_illustrative_numbers():
    m = re.search(r"const NUM = Object\.assign\(\{ perDay: ([\de.]+), terms: (\d+), early: (\d+), feePct: ([\d.]+) \}", JS)
    assert m, "NUM not found in story.js"
    per_day, terms, early, fee = float(m[1]) / 1e6, int(m[2]), int(m[3]), float(m[4])
    text = re.sub(r"<[^>]+>", "", HTML)
    assert f"pay in {terms} days" in text
    assert f"on day {early}" in text
    assert f"${100 - fee:.2f} for every $100" in text
    assert f"${per_day:g} million a day" in text


def test_numbers_are_labelled_illustrative():
    assert "Illustrative numbers" in HTML
    assert "illustrative" in HTML.split('<footer')[1]


def test_no_build_step_and_no_outside_scripts():
    assert re.findall(r'<script[^>]+src="(https?:)', HTML) == []
    assert "import " not in JS.split("\n", 1)[0]


def test_company_page_files_exist():
    html = (SITE / "company.html").read_text()
    for ref in re.findall(r'(?:src|href)="((?:assets|img)/[^"]+)"', html):
        assert (SITE / ref).is_file(), ref
    assert "company.html?c=" in (SITE / "assets" / "ranking.js").read_text()
    for page in ("index.html", "explore.html", "method.html", "story.html"):
        html = (SITE / page).read_text()
        for ref in re.findall(r'(?:src|href)="((?:assets|img)/[^"]+)"', html):
            assert (SITE / ref).is_file(), (page, ref)
        assert 'class="topbar"' in html, page
