# Float: handover notes

## Where things stand (2 Dec 2026)

**Done: the opening scroll story** (`site/index.html`), in the punk-zine collage style on a clean off-white page (Inter for all reading text). Nothing else is built yet.

- First screen: a street of photocopied cutouts on paper (a shop, a tower, a bank, a factory: real Detroit photos,
  about 1900–1915, from the Library of Congress) with a ransom-note headline: "Big companies pay their suppliers
  MONTHS LATE. Banks fill the gap, UNTIL THEY DON'T." Marker labels: customers, the company, the bank, the supplier.
- Colour has meaning: company pink, bank cobalt, shop yellow, supplier plain photocopy (red when it runs out of cash).
  Money (1860s bank note proofs) is the only green.
- Four scroll steps, one thing changing in each:
  1. **Customers pay**: a marker arrow draws shop -> tower; notes follow it into a heap in front of the tower.
  2. **The company holds the money**: a "DAY 0 -> DAY 90 / $90M HELD" counter ticks while the heap grows; a dotted
     arrow to the factory, crossed out, says "not paid until day 90!".
  3. **The bank steps in**: an arrow draws bank -> factory; notes flow into the factory's heap; "day 10: $98.50 per $100".
  4. **The bank disappears**: the bank is ripped off the page (torn scraps and tape stay behind), the arrow snaps, its
     notes fall to the street, the factory's heap drains, the factory reprints in red, "OUT OF CASH". Greensill line.
- Motion: drawn 12 times a second; each cutout jitters on its own rate; pieces slam in when their step arrives.
  Scrolling back up rewinds. `prefers-reduced-motion`: no jitter, slams or flying notes, just each step's end state.
- Numbers are made up and labelled "Illustrative numbers": `NUM` at the top of `site/assets/story.js`.
- Phones: the first screen re-stacks the cutouts into a poster under the headline; each step then frames the buildings it's about, with the text card underneath.

**Done: the ranking** (below the story, `site/assets/ranking.js`): "These companies are holding THEIR SUPPLIERS' MONEY".
S&P 500 companies from their latest 10-K, one row each, the bar a line of cut-out notes. Sort by money held, days to
pay, supplier finance (bank program), or biggest stretch; filter by industry; every row links to its SEC filing;
left-out companies are listed with the reason.

**Done: the SEC pipeline** (`pipeline/`, `python -m pipeline --help`): S&P 500 seed list, SEC company-facts
collector, metrics, state files in `data/state/companies/`, export to `site/data/ranking.json`, daily GitHub Action
(`.github/workflows/daily-collect.yml`, 06:41 UTC). See ROADMAP.md for the phases still to come.

**Owner's step: add the SEC secret.** On GitHub: Float repository → Settings → Secrets and variables → Actions →
New repository secret, name `SEC_USER_AGENT`, value like `Float research <your email>`. SEC refuses requests
without a contact email. Until it is set, the daily Action fails (and GitHub emails you).

**Not started (on purpose):** clicking a company to replay the street (phase 2), footnote reading (phase 3, owner
chose code-only for now), trouble watch (phase 4).

**Art pipeline:** `python pipeline/art/make_punk.py` rebuilds `site/img/punk/` from `assets/collage-sources/`
(outlines are traced in `pipeline/art/make_collage.py`). Sources and rights: `assets/collage-sources/SOURCES.md`.
Style tests that led here: `prototypes/collage-test.html` (calm) and `prototypes/punk-test.html` (chosen).

## Site map (2 Dec 2026, DECISIONS 64)
- `index.html` **Now**: lookup, totals, latest-changes feed (`assets/now.js`)
- `explore.html` **Explore**: the ranking (`assets/ranking.js`)
- `story.html` **How it works**: the scroll story (`assets/story.js`)
- `method.html` **Method**: formulas and known gaps
- `company.html?c=<CIK>`: one company's cycle, facts and history (`assets/company.js` + `story.js`)
- `assets/site.js`: menu, shared data load, lookup, formatters
Look: financial newsprint (white paper, black ink, green = money, red = trouble). See DECISIONS 61-64.

## How to run it

```bash
cd site && python3 -m http.server 8000
```
Then open http://localhost:8000. No build step, no dependencies.

Refresh the data by hand (the daily Action does this):
```bash
SEC_USER_AGENT="Float research you@example.org" python -m pipeline daily-collect
```
`--force` on `collect` re-reads every company (about 20 minutes); normally only companies with new filings are read.

Tests (Python 3.12, `pip install -r requirements.txt`): `python -m pytest -q`. They also run on
GitHub Actions on every push to `main`.

If the art changes, rebuild the cutouts and re-check the positions at the top of `site/assets/story.js`
(`PIECES`, `PATHS`, `HEAPS`, in pixels of the 1600x900 desk):
```bash
python pipeline/art/make_punk.py
```

## Files

| Path | What |
|---|---|
| `site/index.html` | The page: stage, building tags, the five scroll sections, footer |
| `site/assets/story.js` | Everything that moves: camera, cutouts, marker arrows, notes, heaps, scroll steps |
| `site/assets/style.css` | Layout, cards, tags; portrait/phone layout under `max-aspect-ratio: 11/10` |
| `site/img/punk/` | Cutouts (shop, tower, bank, factory, factory-red), bank-residue, three notes |
| `pipeline/art/make_punk.py` | Builds `site/img/punk/` from the public-domain sources |
| `scripts/cf-build.sh` | Cloudflare Pages build step (copied from Ripple: scrambles the published JS) |
| `assets/`, `prototypes/` | Source art (old AI placeholders + `collage-sources/`) and every prototype |

## Hosting (owner's step, not done yet)

The repository is private: https://github.com/yzymbiote/Float. To publish on Cloudflare Pages, the
same way as Ripple: Cloudflare dashboard → Workers & Pages → Create → Pages → connect the
`yzymbiote/Float` repository, production branch `main`, build command `bash scripts/cf-build.sh`,
build output directory `site`. Every push to `main` then redeploys.

## Next steps (when the owner says go)

1. SEC pipeline in `pipeline/` (company facts: accounts payable, cost of goods sold, supplier finance
   program obligations; verify the XBRL tag names first), with a scheduled GitHub Action like Ripple's
   daily collect. The scheduled workflow is added with that pipeline, so it has something to run.
2. The ranking: "These companies are holding their suppliers' money".
3. Click a company: replay the street with its real numbers (feed them into `NUM`; show the bank
   steps only if it discloses a supplier finance program).


## Current focus (Dec 2026): the site is one page, `site/index.html` (the orbit, formerly "Watch")
- The owner chose this page as the whole site (DECISIONS 94); the Now, Explore, story, method and company pages were
  removed (they're in git history). Three.js r128, no build. Run locally: `cd site && python3 -m http.server`. It reads the daily `data/ranking.json`, so it updates itself.
- The question it answers (DECISIONS 89): which big companies are paying their suppliers later? A "Slowing down most"
  list (red = 20+ days later than a year ago), each tappable; a warning sign, not proof of trouble.
- The picture: an engraved heart = the banks (supplier finance money) at the centre of an orrery. Each globe is a
  company; distance = days to pay, one lap = one payment cycle; size = money held; each industry on its own plane.
  Green paths and a green ring on each beat = the banks' money reaching the companies it keeps going.
- Tap or search a company: the camera flies to it, its orbit is drawn bold (last year's dashed), a side panel
  (bottom sheet on phones) shows its numbers, history chart and filing link.
- First visit: four plate captions point at the heart, a green path, a globe and a red globe ("Explain" replays them).
- Hidden tuning panel: press T or add `#tune` (DECISIONS 70).
- Heart mesh: `site/assets/heart.b64.txt`, built by `pipeline/art/make_heart.py` from `pipeline/art/heart_base.json`
  (CC0 model). Bank note images: `site/img/notes/`.
- The old preview artifact (https://claude.ai/artifact/6YKTJUM1rJ1RKcqMT7E4LW) is frozen at version 36; work happens
  in the repo now.
- Work lean: few screenshots, batch feedback. Owner handed over full control on 3 Dec to keep improving it.
