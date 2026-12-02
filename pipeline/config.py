"""Paths and settings. Secrets come from the environment, never from files in the repo."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
SEED = DATA / "seed"
STATE = DATA / "state"
COMPANY_STATE = STATE / "companies"
SITE_DATA = ROOT / "site" / "data"

# SEC asks automated tools to identify themselves with a contact email (fair-access policy).
# Set SEC_USER_AGENT, e.g. "Float research contact@example.org"; on GitHub it is a repository secret.
SEC_USER_AGENT = os.environ.get("SEC_USER_AGENT", "").strip()
SEC_MAX_PER_SECOND = 5          # SEC allows 10; stay well under

BASELINE_DAYS = 30              # "float" = payables held beyond this many days of costs
YEARS_KEPT = 12                 # fiscal years of history kept per company
