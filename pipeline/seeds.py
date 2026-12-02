"""The list of companies Float covers: the S&P 500, from Wikipedia's constituents table (which carries SEC CIKs).
Saved to data/seed/companies.json; share classes of one company (GOOGL/GOOG) collapse to one CIK later."""
import json
from datetime import date
from html.parser import HTMLParser

from . import config
from .http import get

URL = "https://en.wikipedia.org/api/rest_v1/page/html/List_of_S%26P_500_companies"


class _Tables(HTMLParser):
    def __init__(self):
        super().__init__(); self.tables = []; self.cur = None; self.row = None; self.cell = None

    def handle_starttag(self, tag, attrs):
        if tag == "table":
            self.cur = []; self.tables.append(self.cur)
        elif tag == "tr" and self.cur is not None:
            self.row = []; self.cur.append(self.row)
        elif tag in ("td", "th") and self.row is not None:
            self.cell = []

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(" ".join("".join(self.cell).split())); self.cell = None
        elif tag == "table":
            self.cur = None

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)


def parse(html):
    p = _Tables(); p.feed(html)
    t = next(t for t in p.tables if t and t[0] and t[0][0].startswith("Symbol"))
    head = t[0]
    out = []
    for r in t[1:]:
        if len(r) != len(head):
            continue
        r = dict(zip(head, r))
        out.append({"ticker": r["Symbol"], "name": r["Security"], "sector": r["GICS Sector"], "sub_industry": r["GICS Sub-Industry"],
                    "hq": r.get("Headquarters Location", ""), "cik": int(r["CIK"]), "country": "US", "source": "sec"})
    return out


def refresh():
    html = get(URL, "Float research project (github.com/yzymbiote/Float)", per_second=1).decode("utf-8")
    companies = parse(html)
    if len(companies) < 480:
        raise RuntimeError(f"only {len(companies)} companies parsed; the page layout may have changed")
    doc = {"source": f"Wikipedia, \"List of S&P 500 companies\" (text CC BY-SA 4.0); retrieved {date.today().isoformat()}",
           "note": "Constituents change a few times a year; refresh with `python -m pipeline seed-sp500`.", "companies": companies}
    (config.SEED / "companies.json").write_text(json.dumps(doc, indent=1) + "\n")
    return companies


def load():
    """Companies to cover, one per CIK (the first share class listed wins)."""
    doc = json.loads((config.SEED / "companies.json").read_text())
    seen, out = set(), []
    for c in doc["companies"]:
        key = (c.get("source", "sec"), c.get("cik") or c.get("id"))
        if key not in seen:
            seen.add(key); out.append(c)
    return out
