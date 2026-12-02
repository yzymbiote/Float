# Float: handover notes

## Where things stand (2 Dec 2026)

**Done: the opening scroll story** (`site/index.html`). Nothing else is built yet.

- First screen: the sunlit gouache street fills the screen with one headline, "Big companies pay
  their suppliers months late. Banks fill the gap, until they don't.", and a label on each building
  (Customers, The company, The bank, The supplier).
- Four scroll steps, one thing moving in each:
  1. **Customers pay**: painted bills flow from the shop into the glass tower.
  2. **The company holds the money**: a day counter ticks to 90 while the tower fills with bills;
     a dotted path to the factory shows the payment that is being held back.
  3. **The bank steps in**: bills flow from the bank's door to the factory, "Day 10: $98.50 of every $100".
  4. **The bank disappears**: the bank fades to an empty lot, the stream snaps and its bills fall to
     the street, the factory turns red ("Out of cash"), and one line on Greensill (March 2021).
- Scrolling back up rewinds each step.
- Numbers are made up and labelled "Illustrative numbers": $1m a day, 90 days to pay, paid early on
  day 10 for a 1.5% fee. They live in one place, `NUM` at the top of `site/assets/story.js`
  (a test checks the story text still matches them).
- Phones: the picture frames the buildings each step is about, with the text card underneath.
- `prefers-reduced-motion`: no moving bills; each step shows its finished state as a still picture.

**Not started (on purpose):** the ranking of real companies from SEC data, and clicking a company
to replay the street with its numbers.

## Art direction change (in progress)

The owner rejected the AI-generated gouache art. A **magazine-cutout collage** test made from public-domain Library of
Congress photos is in `prototypes/collage-test.html` (first screen and step 1). The live story in `site/` still uses
the gouache art until the owner approves the collage. Rebuild the cutouts with `python pipeline/art/make_collage.py`.
To view the test: `cd prototypes && python3 -m http.server 8000`, then open http://localhost:8000/collage-test.html.

## How to run it

```bash
cd site && python3 -m http.server 8000
```
Then open http://localhost:8000. No build step, no dependencies.

Tests (Python 3.12, `pip install -r requirements.txt`): `python -m pytest -q`. They also run on
GitHub Actions on every push to `main`.

If `assets/gouache3d.jpg` is replaced, rebuild the "bank gone" patch and re-check the building
outlines at the top of `site/assets/story.js` (`G`, in pixels of the 1536x864 painting):
```bash
python pipeline/art/make_bank_gone.py
```

## Files

| Path | What |
|---|---|
| `site/index.html` | The page: stage, building tags, the five scroll sections, footer |
| `site/assets/story.js` | Everything that moves: camera, painted bills, streams, spring piles, scroll steps |
| `site/assets/style.css` | Layout, cards, tags; portrait/phone layout under `max-aspect-ratio: 11/10` |
| `site/img/` | `gouache3d.jpg` (street), `bills.png` (8 bill poses, 128px cells, pose 7 edge-on), `bank-gone.png` |
| `pipeline/art/make_bank_gone.py` | Builds `bank-gone.png` from the painting itself |
| `scripts/cf-build.sh` | Cloudflare Pages build step (copied from Ripple: scrambles the published JS) |
| `assets/`, `prototypes/` | Source art and the design-session prototypes, unchanged |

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
