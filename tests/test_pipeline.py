"""Pipeline tests on SEC-shaped made-up data (no network)."""
from datetime import date

from pipeline import export_site, metrics, periods, seeds


def f(val, end, start=None, form="10-K", filed="2025-03-01", accn="0000000001-25-000001"):
    e = {"val": val, "end": end, "form": form, "filed": filed, "accn": accn}
    if start:
        e["start"] = start
    return e


def facts():
    return {"us-gaap": {
        "CostOfGoodsAndServicesSold": {"units": {"USD": [
            f(365_000, "2024-12-31", "2024-01-01"),
            f(330_000, "2023-12-31", "2023-01-01", filed="2024-03-01"),
            f(300_000, "2023-12-31", "2023-01-01", filed="2025-03-01"),          # restated later: latest filing wins
            f(90_000, "2024-09-30", "2024-07-01", form="10-Q"),                  # a quarter: ignored
        ]}},
        "AccountsPayableCurrent": {"units": {"USD": [f(90_000, "2024-12-31"), f(60_000, "2023-12-31", filed="2024-03-01")]}},
        "Revenues": {"units": {"USD": [f(500_000, "2024-12-31", "2024-01-01")]}},
        "AccountsReceivableNetCurrent": {"units": {"USD": [f(50_000, "2024-12-31")]}},
        "InventoryNet": {"units": {"USD": [f(40_000, "2024-12-31")]}},
        "SupplierFinanceProgramObligation": {"units": {"USD": [f(30_000, "2024-12-31")]}},
        "SupplierFinanceProgramObligationAddition": {"units": {"USD": [f(120_000, "2024-12-31", "2024-01-01")]}},
    }}


def record(sector="Consumer Staples", f_=None):
    return {"cik": 123, "ticker": "TST", "name": "Test Co", "sector": sector, "country": "US", "source": "sec",
            "years": periods.by_year(f_ or facts())}


def test_years_and_restatement():
    ys = periods.by_year(facts())
    assert [y["end"] for y in ys] == ["2024-12-31", "2023-12-31"]
    assert ys[1]["values"]["cost_of_sales"]["val"] == 300_000          # restated figure
    assert ys[0]["values"]["payables"]["tag"] == "AccountsPayableCurrent"


def test_53_week_year_counts_and_short_periods_do_not():
    fx = {"us-gaap": {"CostOfRevenue": {"units": {"USD": [f(1, "2025-02-01", "2024-01-28"), f(2, "2024-06-30", "2024-01-01")]}}}}
    assert [y["end"] for y in periods.by_year(fx)] == ["2025-02-01"]


def test_metrics():
    m = metrics.year_metrics(periods.by_year(facts())[0])
    assert m["dpo"] == 90.0                                    # 90k / 365k x 365
    assert m["float"] == 90_000 - 30_000                       # beyond 30 days of costs
    assert m["dso"] == 36.5 and m["dio"] == 40.0 and m["ccc"] == round(36.5 + 40 - 90, 1)
    assert m["scf_share"] == round(30_000 / 90_000, 3)


def test_stretch_and_source_link():
    s = metrics.summarize(record(), today=date(2025, 6, 1))
    assert s["stretch"] == round(90.0 - 60_000 / 300_000 * 365, 1)
    assert s["source"]["url"] == "https://www.sec.gov/Archives/edgar/data/123/000000000125000001/0000000001-25-000001-index.htm"


def test_scf_tags_kept_even_if_unknown():
    y = periods.by_year(facts())[0]
    assert y["scf_tags"]["SupplierFinanceProgramObligationAddition"] == 120_000


def test_broad_payables_fallback_is_marked():
    fx = facts()
    fx["us-gaap"]["AccountsPayableAndAccruedLiabilitiesCurrent"] = fx["us-gaap"].pop("AccountsPayableCurrent")
    m = metrics.year_metrics(periods.by_year(fx)[0])
    assert m["notes"] == ["includes accrued liabilities"]


def test_exclusions():
    assert "financial" in metrics.summarize(record(sector="Financials"), today=date(2025, 6, 1))["excluded"]
    assert "latest usable year" in metrics.summarize(record(), today=date(2028, 1, 1))["excluded"]
    no_cogs = {"us-gaap": {"Revenues": facts()["us-gaap"]["Revenues"], "AccountsPayableCurrent": facts()["us-gaap"]["AccountsPayableCurrent"]}}
    assert "cost of sales" in metrics.summarize(record(f_=no_cogs), today=date(2025, 6, 1))["excluded"]


def test_export_ranks_by_float():
    a, b = record(), record()
    b.update(cik=456, ticker="BIG", name="Big Co")
    b["years"][0]["values"]["payables"]["val"] = 200_000
    d = export_site.build([a, b], today=date(2025, 6, 1))
    assert [r["ticker"] for r in d["companies"]] == ["BIG", "TST"]


def test_seed_list_is_unique_by_cik():
    cs = seeds.load()
    assert len(cs) == len({c["cik"] for c in cs}) and len(cs) > 480


def test_year_end_balance_cites_the_annual_report():
    fx = facts()
    fx["us-gaap"]["AccountsPayableCurrent"]["units"]["USD"].append(f(90_000, "2024-12-31", form="10-Q", filed="2025-05-01", accn="Q"))
    y = periods.by_year(fx)[0]
    assert y["values"]["payables"]["form"] == "10-K"


def test_implausible_cost_of_sales_falls_through_to_next_tag():
    fx = facts()
    fx["us-gaap"]["CostOfGoodsAndServicesSold"]["units"]["USD"].insert(0, f(1_000, "2024-12-31", "2024-01-01", filed="2025-04-01"))
    fx["us-gaap"]["CostsAndExpenses"] = {"units": {"USD": [f(400_000, "2024-12-31", "2024-01-01")]}}
    y = periods.by_year(fx)[0]
    assert y["values"]["cost_of_sales"]["tag"] == "CostsAndExpenses"
    assert "total operating costs" in y["values"]["cost_of_sales"]["note"]


def test_health_insurers_and_impossible_days_left_out():
    r = record(); r["sector"] = "Health Care"; r["sub_industry"] = "Managed Health Care"
    assert "health insurer" in metrics.summarize(r, today=date(2025, 6, 1))["excluded"]
    r = record(); r["years"][0]["values"]["payables"]["val"] = 2_000_000
    assert "over a year" in metrics.summarize(r, today=date(2025, 6, 1))["excluded"]


def test_bank_days_from_program_rollforward():
    fx = facts()
    fx["us-gaap"]["SupplierFinanceProgramObligationDecreaseSettlement"] = {"units": {"USD": [f(120_000, "2024-12-31", "2024-01-01")]}}
    s = metrics.summarize(record(f_=fx), today=date(2025, 6, 1))
    assert s["latest"]["scf_repaid"] == 120_000
    assert s["bank_days"] == round(30_000 / 120_000 * 365, 1)     # no prior-year balance: end balance stands in
