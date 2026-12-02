"""SEC EDGAR XBRL company facts (https://data.sec.gov/api/xbrl/companyfacts/CIK##########.json).

Free, no key, but SEC requires a User-Agent with a contact email, and at most 10 requests a second.
The small submissions file is checked first so companies with no new filing are skipped."""
from datetime import date

from .. import config
from ..http import get_json
from ..periods import by_year
from .base import Collector

FACTS = "https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json"
SUBMISSIONS = "https://data.sec.gov/submissions/CIK{cik:010d}.json"
RELEVANT = ("10-K", "10-K/A", "10-Q", "10-Q/A", "10-KT")


class SecCompanyFacts(Collector):
    source = "sec"

    def _get(self, url):
        if not self.user_agent:
            raise RuntimeError("SEC_USER_AGENT is not set (SEC requires a contact email in the User-Agent).")
        return get_json(url, self.user_agent, per_second=config.SEC_MAX_PER_SECOND)

    def latest_filing(self, company):
        j = self._get(SUBMISSIONS.format(cik=company["cik"]))
        if not j:
            return None
        r = j.get("filings", {}).get("recent", {})
        for accn, form, filed in zip(r.get("accessionNumber", []), r.get("form", []), r.get("filingDate", [])):
            if form in RELEVANT:
                return {"accession": accn, "form": form, "filed": filed, "sic": j.get("sic"), "sic_description": j.get("sicDescription"),
                        "fiscal_year_end": j.get("fiscalYearEnd")}
        return None

    def collect(self, company, latest=None):
        j = self._get(FACTS.format(cik=company["cik"]))
        if not j:
            return None
        rec = {k: company[k] for k in ("cik", "ticker", "name", "sector", "sub_industry", "country", "source") if k in company}
        rec.update({"entity_name": j.get("entityName"), "currency": "USD", "last_filing": latest,
                    "years": by_year(j.get("facts", {}), keep=config.YEARS_KEPT), "collected_at": date.today().isoformat()})
        if latest:
            rec["sic"], rec["sic_description"] = latest.get("sic"), latest.get("sic_description")
        return rec
