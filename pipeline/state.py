"""State lives in small text files under data/state/, committed to git, so any fresh machine rebuilds the site
(the same idea as Ripple's state files). One JSON file per company; one line per collect run in a log."""
import json
from datetime import datetime, timezone

from . import config


def company_path(company):
    key = company.get("cik") or company.get("id")
    return config.COMPANY_STATE / f"{company.get('source', 'sec')}-{key}.json"


def load_company(company):
    p = company_path(company)
    return json.loads(p.read_text()) if p.exists() else None


def save_company(rec):
    config.COMPANY_STATE.mkdir(parents=True, exist_ok=True)
    company_path(rec).write_text(json.dumps(rec, indent=1, sort_keys=True) + "\n")


def all_companies():
    return [json.loads(p.read_text()) for p in sorted(config.COMPANY_STATE.glob("*.json"))]


def log_run(entry):
    config.STATE.mkdir(parents=True, exist_ok=True)
    entry = {"at": datetime.now(timezone.utc).isoformat(timespec="seconds"), **entry}
    with (config.STATE / "collect_log.jsonl").open("a") as f:
        f.write(json.dumps(entry) + "\n")
