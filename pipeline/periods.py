"""Turn a pile of reported facts into one value per measure per fiscal year.

Rules (DECISIONS.md):
- Annual figures come from annual reports (10-K and amendments; other forms for foreign collectors).
- A flow (costs, revenue) must cover about a year: 350-380 days, so 52/53-week years count.
- A balance (payables, receivables...) is taken at the fiscal year's end date, from an annual report when one has it
  (quarterly reports repeat last year-end's balance; the site should cite the annual report).
- If the same period was reported more than once (restatements, later comparatives), the latest filing wins.
- Fiscal years are the end dates of annual cost-of-sales or revenue figures.
"""
from datetime import date

from .concepts import COST_SHARE_OF_REVENUE, FLOWS, MEASURES, SCF_PATTERN

ANNUAL_FORMS = ("10-K", "10-K/A", "10-KT", "10-KT/A")


def _days(a, b):
    return (date.fromisoformat(b) - date.fromisoformat(a)).days


def _latest(entries):
    """One entry per period: the latest filing wins."""
    best = {}
    for e in entries:
        key = (e.get("start"), e["end"])
        if key not in best or e.get("filed", "") > best[key].get("filed", ""):
            best[key] = e
    return best


def annual_flows(entries, forms=ANNUAL_FORMS):
    ok = [e for e in entries if e.get("start") and e.get("form", "") in forms and 350 <= _days(e["start"], e["end"]) <= 380]
    return {k[1]: v for k, v in _latest(ok).items()}           # keyed by end date


def balances(entries, forms=ANNUAL_FORMS):
    ok = [e for e in entries if not e.get("start")]
    out = {k[1]: v for k, v in _latest(ok).items()}
    out.update({k[1]: v for k, v in _latest([e for e in ok if e.get("form", "") in forms]).items()})   # annual wins
    return out


def usd(facts, taxonomy, tag):
    return (((facts.get(taxonomy) or {}).get(tag) or {}).get("units") or {}).get("USD") or []


def fiscal_years(facts, keep, forms=ANNUAL_FORMS):
    ends = {}
    for measure in ("cost_of_sales", "revenue"):
        for tax, tag, _ in MEASURES[measure]:
            for end, e in annual_flows(usd(facts, tax, tag), forms).items():
                ends.setdefault(end, e["start"])
    return sorted(ends.items(), reverse=True)[:keep]


def by_year(facts, keep=12, forms=ANNUAL_FORMS):
    """[{end, start, values: {measure: {...}}, scf_tags: {...}}], newest first."""
    years = fiscal_years(facts, keep, forms)
    flows, bals = {}, {}
    for measure, options in MEASURES.items():
        for tax, tag, note in options:
            entries = usd(facts, tax, tag)
            table = annual_flows(entries, forms) if measure in FLOWS else balances(entries, forms)
            flows.setdefault(measure, []).append((tag, note, table))
    scf_extra = {}
    for tag, body in (facts.get("us-gaap") or {}).items():
        if SCF_PATTERN in tag:
            scf_extra[tag] = balances((body.get("units") or {}).get("USD") or [], forms)
            scf_extra[tag].update(annual_flows((body.get("units") or {}).get("USD") or [], forms))
    out = []
    for end, start in years:
        values = {}
        for measure in sorted(flows, key=lambda m: m == "cost_of_sales"):   # revenue first: cost of sales is checked against it
            for tag, note, table in flows[measure]:     # first tag in preference order that has this year wins
                e = table.get(end)
                if e is None:
                    continue
                if measure == "cost_of_sales" and "revenue" in values and values["revenue"]["val"] > 0:
                    lo, hi = COST_SHARE_OF_REVENUE
                    if not lo <= e["val"] / values["revenue"]["val"] <= hi:
                        continue
                values[measure] = {"val": e["val"], "tag": tag, "note": note, "form": e.get("form"), "filed": e.get("filed"), "accn": e.get("accn")}
                break
        scf_tags = {t: tbl[end]["val"] for t, tbl in scf_extra.items() if end in tbl}
        out.append({"end": end, "start": start, "values": values, "scf_tags": scf_tags})
    return out
