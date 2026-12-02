# Float roadmap: matching Ripple's depth

The owner wants Float built to the same level of complexity as Ripple (2 Dec 2026). This maps each part of
Ripple onto Float. Phases are in build order; each one ends with something visible on the site.

## What "Ripple-level" means (measured 2 Dec 2026)

| | Ripple | Float today |
|---|---|---|
| Python | ~4,700 lines: 7 collectors (SEC, Korea, Japan, GDELT, Google News, prices), filing cutter, AI job queue + checkers, event lifecycle, state files, review server, site export, 21 CLI commands | 2 art scripts |
| Automation | Daily GitHub Action (collect, queue, export, commit), 2 scheduled Claude sessions (AI jobs at 03:07, reviews at 04:37 HK), failure alerts | Tests on push |
| AI | Small daily work queue; Claude reads excerpts on the owner's plan (zero cost); every answer checked by code (quotes word for word, names must match) | None |
| Data | 64 companies, 43 places, links with quoted sources, events with a life cycle, state as text files so any machine rebuilds | Illustrative numbers |
| Site | 9+ pages: home, world globe (~1,200-line scene), explore, company, event pages, weekly brief, archive, map, share images | Opening story |
| Tests / docs | 53 tests; 142 numbered decisions; HANDOVER, AI_TASKS, REVIEW_TASKS | 4 tests; 31 decisions |

## Phase 1: the SEC numbers (pipeline + ranking)
- `pipeline/collectors/sec_companyfacts.py`: SEC XBRL company facts for every US filer that reports the fields
  below; `frames` API for cross-company snapshots. User-Agent from a GitHub secret (`SEC_USER_AGENT`), rate-limited.
- Fields: accounts payable, cost of revenue / COGS, revenue, receivables, inventory, and the supplier finance program
  elements from ASU 2022-04 (obligation amount; roll-forward from fiscal 2024). Exact tag names verified first and
  recorded in DECISIONS.md, with fallbacks for companies that tag differently.
- `pipeline/metrics.py`: days payable (DPO), days sales (DSO), days inventory (DIO), cash conversion cycle, "float"
  in dollars (payables held beyond a 30-day baseline, method stated on the site), supplier-finance share of payables,
  and year-on-year stretch. Every number carries company, form, filing date, period and accession number.
- `data/state/*.jsonl` like Ripple, so any machine rebuilds; `python -m float_pipeline daily-collect`.
- Daily GitHub Action (collect -> compute -> export `site/data/` -> commit), with failure alerts.
- Site: **the ranking** ("These companies are holding their suppliers' money"), one row per company, the bar a
  stack of cut-out notes, amount and days to pay, filters by industry (SIC code). Source line on every row.
- Tests for parsing, units, fiscal periods, restatements, missing tags.

## Phase 2: company pages (the replay)
- `company.html?c=<cik>`: the opening street replayed with that company's real numbers (its days to pay, its float,
  the bank steps only if it discloses a supplier finance program).
- History: DPO and float over the last 5+ years, quarter by quarter, so "stretching" is visible.
- Peer strip: same-industry companies side by side.
- "Where this comes from": every figure linked to the filing on EDGAR.
- Share images per company (like Ripple's `og-images.js`), drawn in the collage style.

## Phase 3: reading the footnotes (AI layer, Ripple's model)
XBRL gives the amount; the details are in the 10-K text. Same zero-cost setup as Ripple:
- Code cuts the "Supplier Finance Programs" note out of each new 10-K/10-Q and queues a small daily work list.
- A scheduled Claude Code session (owner's plan) follows `AI_TASKS.md`:
  Job 1, program terms: which bank(s), payment terms offered (e.g. "up to 120 days"), confirmed amount, whether
  terms were extended; Job 2, news check (below); Job 3, plain-English explainer per company.
- Code checks every answer: quotes must appear word for word, numbers must match XBRL where both exist, bank names
  must match a known list or go to review.
- Local review page (`python -m float_pipeline review`) to approve or reject, like Ripple's.

## Phase 4: trouble watch (events with a life cycle)
- GDELT + Google News searches for supplier-finance stress: lenders pulling programs, downgrades citing payables,
  regulators, Greensill-type collapses. Pre-filtered by code, checked by Job 2.
- Events with a life cycle (active -> fading -> resolved) and an archive, as in Ripple.
- Each event page shows which companies on the ranking are exposed (same bank, same industry, large program).

## Phase 5: the rest of the site
- **Explore**: sort and filter every company (industry, size, DPO, program size, stretch).
- **Stretch watch**: who lengthened payment terms most in the latest filings.
- **Weekly brief**: drafts itself from the data; copy as newsletter or social thread; print.
- **Method page**: every formula, every tag, known gaps (fiscal years, restatements, companies that don't disclose).
- Cloudflare Pages live (owner connects the repo), share images in the daily run.

## Open decisions for the owner
1. Scheduled Claude session for Phase 3 (like Ripple's 3am one), or code-only until later?
2. Universe: every US filer that reports the fields (thousands, ranking shows the top), or a curated list
   (e.g. S&P 500) like Ripple's 64 companies?
3. Foreign filers (Ripple has Korea and Japan): later, or not at all?
