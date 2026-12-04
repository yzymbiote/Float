"""Float pipeline commands. `python -m pipeline <command> --help` for details.

  seed-sp500        refresh data/seed/companies.json from Wikipedia's S&P 500 table
  collect           fetch filings for companies whose filings changed (or --force all; --only TICKER ...)
  export            compute metrics from data/state/ and write site/data/ranking.json
  daily-collect     collect + export (what the scheduled GitHub Action runs); --strict fails if any company failed
  concepts-report   which tags companies actually used, and every supplier-finance tag seen
  status            what's in the state files
"""
import argparse
import collections
import sys
import time

from . import config, export_site, seeds, state
from .collectors import collector_for
from .http import Refused


def collect(only=None, force=False, limit=None, verbose=True):
    companies = seeds.load()
    if only:
        want = {t.upper() for t in only}
        companies = [c for c in companies if c["ticker"].upper() in want]
    if limit:
        companies = companies[:limit]
    done = skipped = 0
    failed = []
    t0 = time.time()
    for i, c in enumerate(companies):
        col = collector_for(c)(config.SEC_USER_AGENT)
        try:
            latest = col.latest_filing(c)
            old = state.load_company(c)
            if not force and old and latest and old.get("last_filing", {}).get("accession") == latest["accession"]:
                skipped += 1
                continue
            rec = col.collect(c, latest)
            if rec is None:
                failed.append((c["ticker"], "no company facts"))
                continue
            state.save_company(rec)
            done += 1
        except Refused:
            raise                                   # a refused User-Agent fails everything; stop at once
        except Exception as e:                      # one bad company must not stop the rest
            failed.append((c["ticker"], f"{type(e).__name__}: {e}"[:200]))
        if verbose and (i + 1) % 50 == 0:
            print(f"  {i + 1}/{len(companies)} ({time.time() - t0:.0f}s)", flush=True)
    state.log_run({"collected": done, "unchanged": skipped, "failed": len(failed), "failures": failed[:30]})
    return done, skipped, failed


def concepts_report():
    used = collections.defaultdict(collections.Counter)
    scf = collections.Counter()
    for rec in state.all_companies():
        for y in rec.get("years", [])[:1]:
            for m, v in y["values"].items():
                used[m][v["tag"]] += 1
            for t in y.get("scf_tags", {}):
                scf[t] += 1
    for m, c in used.items():
        print(m, dict(c.most_common()))
    print("supplier finance tags (latest year):", dict(scf.most_common()))


def main(argv=None):
    ap = argparse.ArgumentParser(prog="python -m pipeline")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("seed-sp500")
    p = sub.add_parser("collect"); p.add_argument("--only", nargs="*"); p.add_argument("--force", action="store_true"); p.add_argument("--limit", type=int)
    sub.add_parser("export")
    p = sub.add_parser("daily-collect"); p.add_argument("--strict", action="store_true")
    sub.add_parser("concepts-report")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    if a.cmd == "seed-sp500":
        print(len(seeds.refresh()), "companies")
    elif a.cmd == "collect":
        done, skipped, failed = collect(a.only, a.force, a.limit)
        print(f"collected {done}, unchanged {skipped}, failed {len(failed)}", *failed[:20], sep="\n  ")
    elif a.cmd == "export":
        d = export_site.export()
        print(f"{len(d['companies'])} companies ranked, {len(d['left_out'])} left out")
    elif a.cmd == "daily-collect":
        done, skipped, failed = collect()
        # if SEC answered for no company at all, leave the site data (and its "updated" date) as it was
        if done or skipped:
            d = export_site.export()
            print(f"collected {done}, unchanged {skipped}, failed {len(failed)}; {len(d['companies'])} ranked")
        else:
            print(f"collected 0, unchanged 0, failed {len(failed)}; site data left as it was")
        for f in failed:
            print("  failed:", *f)
        if a.strict and failed:
            return 1
    elif a.cmd == "concepts-report":
        concepts_report()
    elif a.cmd == "status":
        recs = state.all_companies()
        print(f"{len(seeds.load())} companies in the seed list, {len(recs)} collected")
    return 0


if __name__ == "__main__":
    sys.exit(main())
