"""How long each company takes to pay its suppliers, and how much of their money that holds.

Per fiscal year (definitions shown on the site's method page):
  days to pay (DPO)      = payables at year end / cost of sales for the year x 365
  days to collect (DSO)  = receivables / revenue x 365
  days of stock (DIO)    = inventory / cost of sales x 365
  cash conversion cycle  = DSO + DIO - DPO
  float                  = payables - cost of sales x BASELINE_DAYS / 365   (money held beyond a 30-day norm; never below 0)
  supplier finance share = supplier finance program obligation / payables
  stretch                = DPO this year - DPO the year before
"""
from datetime import date

from . import config


def _v(values, measure):
    x = values.get(measure)
    return None if x is None else x["val"]


def year_metrics(year):
    v = year["values"]
    ap, cogs, rev, ar, inv, scf = (_v(v, m) for m in ("payables", "cost_of_sales", "revenue", "receivables", "inventory", "scf_obligation"))
    out = {"end": year["end"], "payables": ap, "cost_of_sales": cogs, "revenue": rev, "scf": scf}
    ok = ap is not None and cogs and cogs > 0
    out["dpo"] = round(ap / cogs * 365, 1) if ok else None
    out["float"] = round(max(0.0, ap - cogs * config.BASELINE_DAYS / 365)) if ok else None
    out["dso"] = round(ar / rev * 365, 1) if ar is not None and rev else None
    out["dio"] = round(inv / cogs * 365, 1) if inv is not None and cogs else None
    out["ccc"] = round(out["dso"] + out["dio"] - out["dpo"], 1) if None not in (out["dso"], out["dio"], out["dpo"]) else None
    out["scf_share"] = round(scf / ap, 3) if scf is not None and ap else None
    out["notes"] = sorted({x["note"] for x in v.values() if x.get("note")})
    out["scf_repaid"] = (year.get("scf_tags") or {}).get("SupplierFinanceProgramObligationDecreaseSettlement")
    return out


def bank_days(latest, prev):
    """Days the bank waits to be repaid: average program obligation over the year / amount repaid in the year x 365."""
    if not latest or not latest.get("scf") or not latest.get("scf_repaid"):
        return None
    start = prev.get("scf") if prev and prev.get("scf") else latest["scf"]
    return round((latest["scf"] + start) / 2 / latest["scf_repaid"] * 365, 1)


def summarize(rec, today=None, max_age_days=730):
    """The company's latest usable year, its history, and why it might be left out of the ranking."""
    today = today or date.today()
    hist = [year_metrics(y) for y in rec.get("years", [])]
    usable = [h for h in hist if h["dpo"] is not None]
    s = {k: rec.get(k) for k in ("cik", "ticker", "name", "sector", "sub_industry", "country")}
    s["history"] = hist
    if rec.get("sector") == "Financials":
        s["excluded"] = "financial company (no cost of sales; payables mean something else)"
        return s
    if rec.get("sub_industry") == "Managed Health Care":
        s["excluded"] = "health insurer (its payables are mostly medical claims, not money owed to suppliers)"
        return s
    if not usable:
        s["excluded"] = "does not report both payables and cost of sales"
        return s
    latest = usable[0]
    if (today - date.fromisoformat(latest["end"])).days > max_age_days:
        s["excluded"] = f"recent annual reports don't put these figures in SEC's data feed (latest usable year: {latest['end'][:4]})"
        return s
    if latest["dpo"] > 365:
        s["excluded"] = f"days to pay over a year ({latest['dpo']:.0f}): the figures don't fit this method, needs a closer look"
        return s
    prev = usable[1] if len(usable) > 1 else None
    year = next(y for y in rec["years"] if y["end"] == latest["end"])
    src = year["values"]["payables"]
    prev_any = hist[hist.index(latest) + 1] if hist.index(latest) + 1 < len(hist) else None
    s.update({"latest": latest, "stretch": round(latest["dpo"] - prev["dpo"], 1) if prev else None, "bank_days": bank_days(latest, prev_any),
              "source": {"form": src.get("form"), "filed": src.get("filed"), "accn": src.get("accn"),
                         "url": filing_url(rec.get("cik"), src.get("accn"))}})
    return s


def filing_url(cik, accn):
    if not cik or not accn:
        return None
    return f"https://www.sec.gov/Archives/edgar/data/{int(cik)}/{accn.replace('-', '')}/{accn}-index.htm"
