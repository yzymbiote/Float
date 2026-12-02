"""Write site/data/ranking.json: what the site's ranking (and later the company pages) read."""
import json
from datetime import date

from . import config
from .metrics import summarize
from .state import all_companies


def build(records, today=None):
    rows, left_out = [], []
    for rec in records:
        s = summarize(rec, today=today)
        if s.get("excluded"):
            left_out.append({"ticker": s["ticker"], "name": s["name"], "why": s["excluded"]})
            continue
        L = s["latest"]
        rows.append({"cik": s["cik"], "ticker": s["ticker"], "name": s["name"], "sector": s["sector"], "sub_industry": s["sub_industry"],
                     "year_end": L["end"], "payables": L["payables"], "cost_of_sales": L["cost_of_sales"], "dpo": L["dpo"],
                     "float": L["float"], "dso": L["dso"], "dio": L["dio"], "ccc": L["ccc"], "scf": L["scf"], "scf_share": L["scf_share"], "scf_repaid": L["scf_repaid"], "bank_days": s["bank_days"],
                     "stretch": s["stretch"], "notes": L["notes"], "source": s["source"],
                     "history": [{"end": h["end"], "dpo": h["dpo"], "float": h["float"], "scf": h["scf"]} for h in s["history"] if h["dpo"] is not None]})
    rows.sort(key=lambda r: -(r["float"] or 0))
    return {"generated": (today or date.today()).isoformat(), "sample": False,
            "method": {"baseline_days": config.BASELINE_DAYS, "source": "SEC EDGAR XBRL company facts, annual reports (10-K)"},
            "companies": rows, "left_out": sorted(left_out, key=lambda x: x["name"] or "")}


def export(records=None, sample=False):
    data = build(all_companies() if records is None else records)
    data["sample"] = sample
    config.SITE_DATA.mkdir(parents=True, exist_ok=True)
    (config.SITE_DATA / "ranking.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    return data
