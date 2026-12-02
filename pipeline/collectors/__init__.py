"""Collectors turn one country's filings into the same company record, so the rest of the pipeline doesn't care
where a number came from. Today: SEC (US). Others (e.g. Japan's EDINET, Korea's OpenDART, as in Ripple) plug in
by adding a module with a Collector subclass and listing it here; companies.json says which one each company uses."""
from .sec_companyfacts import SecCompanyFacts

COLLECTORS = {"sec": SecCompanyFacts}


def collector_for(company):
    return COLLECTORS[company.get("source", "sec")]
