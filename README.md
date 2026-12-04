# Float

**Which big companies are paying their suppliers later?**

**Live site: https://yzymbiote.github.io/Float/**

![Float: S&P 500 companies orbit an engraved heart that stands for the banks](docs/screenshot.jpg)

Paying suppliers later is often one of the first things a company does when cash gets tight, though some
do it simply because they can. Float tracks how long every S&P 500 company takes to pay its suppliers, and who
is slowing down. It reads the numbers straight from the companies' annual reports at the SEC and updates
itself every day.

## Reading the page

- **Each globe is a company.** The farther it orbits from the centre, the longer it takes to pay. One lap is
  one payment cycle. Its size is how much of its suppliers' money it is holding.
- **Red means a warning sign:** the company now takes 20 or more days longer to pay than a year ago.
- **The heart is the banks.** Through *supplier finance* programs, a bank pays a company's suppliers early and
  the company repays the bank later. That lets the company wait longer while its suppliers still get paid.
  The green notes are that money on its way. Tap the heart to see how much the banks are carrying.
- **Each industry orbits on its own ring.**

![A company's panel: days to pay, the change, its bank program and how it compares with its industry](docs/screenshot-company.jpg)

## What you can do

| | |
|---|---|
| **Find a company** | Search by ticker or name. The camera flies to it and opens its panel: days to pay, the change on last year, how many years in a row it has slowed, its bank program, a 10-year chart and a link to the filing. |
| **Compare with its industry** | Every panel says whether a company is slowing on its own or along with its whole industry. |
| **Browse lists** | Slowing, Slowest, Bank programs, Speeding up, Following and Due soon. |
| **Filter by industry** | Leaves just one industry in the scene and the lists. |
| **Follow companies** | Saved in your browser. When a followed company files a new report, you'll see what changed on your next visit. |
| **See what's coming** | Each company shows when its next annual report is expected, and *Due soon* lists the next 8 weeks. |
| **Replay 10 years** | Plays 2015 to now, with the orbits moving in or out as payment times change. |
| **Share** | Every company has its own link, e.g. [`#WMT`](https://yzymbiote.github.io/Float/#WMT), and so do [the banks](https://yzymbiote.github.io/Float/#banks). |

## Where the numbers come from

Everything comes from the [SEC's XBRL company facts](https://www.sec.gov/search-filings/edgar-application-programming-interfaces):
the figures companies tag in their annual reports (10-K). Every company panel links to the filing it used.

| Measure | How it's worked out |
|---|---|
| Days to pay suppliers | payables at year end ÷ cost of sales for the year × 365 |
| Change on last year | this year's days to pay − last year's |
| Suppliers' money held | payables beyond 30 days of costs: payables − cost of sales × 30 ÷ 365 (never below 0) |
| Bank program | the supplier finance obligation companies have had to disclose since 2023 (ASU 2022-04) |
| Days the bank waits | average program balance over the year ÷ amount repaid in the year × 365 |
| Industry typical | the median company in the same sector |
| Next annual report | last year end + 1 year + that company's usual gap before filing (an estimate) |

**Left out:** banks, insurers and other financial companies (their "payables" mean something else), health
insurers (their payables are mostly medical claims), and companies that don't tag both payables and cost of
sales. That's about 160 of the 500. A slowdown is a warning sign, not proof of trouble: strong companies
sometimes stretch payments simply because they can. **Not investment advice.**

## How it stays up to date

Two GitHub Actions keep it current, with no server:

1. **Daily collect** (`.github/workflows/daily-collect.yml`, 06:41 UTC) asks the SEC which companies have
   filed something new. It re-reads only those, recomputes, writes `site/data/ranking.json` and commits it.
   It needs the repository secret `SEC_USER_AGENT` (a name and contact email): the SEC refuses automated
   requests without one.
2. **Publish site** (`.github/workflows/pages.yml`) puts `site/` on GitHub Pages after every collect and every
   change to the site on `main`.

## Run it yourself

```sh
# the site: static files, no build step
cd site && python3 -m http.server        # then open http://localhost:8000

# the data (Python 3.12)
pip install -r requirements.txt
export SEC_USER_AGENT="Your name you@example.com"
python -m pipeline daily-collect         # collect new filings + write site/data/ranking.json
python -m pipeline --help                # all commands: collect, export, status, concepts-report, …

python -m pytest -q                      # tests
```

The site is one page, `site/index.html`, drawn with [three.js](https://threejs.org/) r128 from a CDN. The heart
is a CC0 anatomical model ([OpenGameArt](https://opengameart.org/content/human-heart)), engraved with a custom shader.

## The repository

| Path | What's there |
|---|---|
| `site/` | the website: `index.html`, `data/ranking.json` (written daily), `assets/` (the heart model) |
| `pipeline/` | Python: SEC collector, metrics, site export, and the script that prepares the heart model |
| `data/state/` | `companies/`: one text file per company with the raw figures it reported, so any machine can rebuild; `collect_log.jsonl`: one line per run |
| `tests/` | pytest checks for the pipeline and the site |
| `docs/` | screenshots for this README |
| `prototypes/`, `assets/` | earlier design experiments, kept for reference |
| `DECISIONS.md` | every design and data decision, numbered, with the reason |
| `HANDOVER.md` | where things stand and how to pick the work up |
