# Float: design decisions so far (ideation session, 2 Dec 2026)

## What Float is
A website that explains supply chain finance and shows it with real company data:
- **Float:** big companies pay suppliers late, holding suppliers' money in the meantime.
- **Supplier finance programs:** a bank pays suppliers early for a fee; the company repays the bank later.
- **When it breaks:** if the bank or fund in the middle disappears (Greensill, 2021), suppliers lose early payment and can run out of cash.

Float is a separate project from Ripple (yzymbiote/Ripple) with its own look. It can reuse Ripple's engineering patterns (Python + scheduled GitHub Actions + static site on Cloudflare Pages, HANDOVER.md / DECISIONS.md).

## Audience and the main rule
- For curious general readers (and the owner). Recruiters are a side benefit, not the target.
- **Three-second rule:** someone glancing at the first screen must understand what Float is about within about three seconds.
- No "earning" the information: no guess-first quizzes. Show the facts directly; interaction is optional, for people who want to go deeper.

## Look
- **Hand-painted gouache**, warm natural colours, with depth (three-quarter view, soft sunlight, cast shadows).
- **Money is painted too:** gouache banknotes that flow, flutter and flip, and pile up. The money must match the art style.
- The owner also likes the risograph palette (pink, cobalt, butter yellow), only as a possible accent.
- Typography in the prototypes: Libre Caslon Text (headlines) + Inter (body).

## Motion rules
- Money flows as a **green stream of painted bills** between places, with natural, weighted motion (springs, easing). Slow, steady, never frantic.
- **Only one company's money moves at a time.** Many simultaneous streams read as "raining money" and nobody can follow them.
- Streams should run along clear paths so you always know where money starts and ends.
- Motion happens because the reader scrolls or acts, not as decoration.

## Site structure (agreed direction)
1. **Opening: the painted street as a short scroll story.** Shop = customers, glass tower = the company, bank = the bank, brick factory = the supplier. As the reader scrolls, one thing happens at a time:
   1. Customers (shop) pay the company (tower).
   2. The company holds the money: a day counter ticks while its pile grows and the factory waits.
   3. The bank steps in: bills flow from the bank to the factory early, minus a fee.
   4. The bank disappears: the stream snaps, bills fall, the factory goes red. Greensill, 2021.
2. **Then the ranking of real companies:** headline "These companies are holding their suppliers' money", one row per company, the bar is a painted stack of bills, with the amount and days to pay.
3. **Click a company in the ranking:** the street comes back as that company, using its real days to pay, its real amount, and the bank part only if it really discloses a supplier finance program.

## Data plan
- US companies must disclose supplier finance program obligations (FASB ASU 2022-04, effective for fiscal years beginning after 15 Dec 2022; the roll-forward came a year later). Look for the XBRL element for supplier finance program obligations in SEC company facts. Verify the exact tag names before relying on them.
- Days to pay suppliers (days payable outstanding) = accounts payable ÷ cost of goods sold × 365. Days to collect from customers (days sales outstanding) = accounts receivable ÷ revenue × 365.
- Source: SEC EDGAR XBRL APIs (companyfacts / frames), free, needs a User-Agent with contact email.
- Every number on the site should show where it came from (company, filing, period).
- Mainly US filers. A world map of where suppliers are would need trade data and is a possible later chapter, not the first screen.

## Tried and rejected (don't repeat)
- Sliders with coins hopping between supplier, company, customers: too fast, distracting, concept didn't land.
- App-style dashboard (timeline, cash chart, KPI cards, calculator): too plain and generic.
- Pixel-art town with trucks: too much like Ripple, rough animation.
- Plain tanks/reservoirs drawn in code: motion liked, but the shapes looked cheap.
- Flat code-drawn building illustrations: too simple, not appealing.
- A single street as the whole site: does not scale to many companies.
- Isometric painted "city of companies" with many flows: looked like a 2010s SimCity game; money looked like rain.
- Gallery of company cards that open a scene: hard to understand at first glance.
- AI-generated painted art as the final look (2 Dec 2026): it reads as AI at a glance, and readers' bias against that would cost trust in a site built on real numbers. The gouache placeholders stay only until the new art lands.

## What was liked
- The first motion test: three places, clear bill streams, tank levels with weight (`prototypes/motion-test.html`).
- Gouache with painted bills (`prototypes/gouache-test.html`), especially the 3D natural-colour street.
- Mockups 1 (ranking) and 3 (the break) in `prototypes/three-first-screens.html`; 3 is the favourite design.

## Art assets (AI-generated placeholders, in `assets/`)
Generated in the owner's Figma file "Float style tests" (file key P8y0AjlrKi075d3KJ6kd8E):
- `gouache3d.jpg`: the 3D sunlit gouache street (node 3:2). Main scene.
- `bills.png`: painted banknote sprite sheet, 8 poses in 128px cells; pose 7 is edge-on (cut from node 2:2).
- `gouache.jpg` (1:3), `gouache2.jpg` (2:3): flat gouache streets, natural and riso colours.
- `kit.png`: 8 isometric buildings, 256x320 cells: retail, tower, tech, factory, warehouse, lab, auto plant, bank (cut from 4:2).
- `ground.jpg` (4:3): painted landscape. `map.jpg` (5:2): painted world map.
These are placeholders; final art may need repainting (for example a street with cutaway buildings so money can visibly pile up inside).

## Build log

### 2 Dec 2026: repository and the opening scroll story
1. New private repository `yzymbiote/Float`. Same shape as Ripple: `site/` (plain JS, no build step,
   Cloudflare Pages with `scripts/cf-build.sh`), `pipeline/` (Python), `data/`, `assets/`, `prototypes/`,
   tests on GitHub Actions. `.gitignore` deliberately has no `site/` line (Ripple lost its website to that).
2. The scheduled GitHub Action is not added yet: it arrives with the SEC pipeline, so it has a job to do.
3. Story layout: the painting is a sticky full-screen canvas; five scroll sections pass over it (headline,
   then one card per step). Cards sit top-left on wide screens (over the sky above the shop, away from
   the action) and below the picture on phones. Each card leaves before the next arrives.
4. The first screen labels the four buildings (Customers, The company, The bank, The supplier). The
   three-second rule needs the roles, not just the headline.
5. One thing moves per step. In step 2 the customer stream stops, so only the day counter and the
   tower's pile move; the held-back payment is a still dotted path labelled "Not paid until day 90".
6. Piles: buildings fill with painted bills like tanks, on springs (from `gouache-test.html`). Streams:
   painted bills along curved paths that flutter and flip (from both prototypes), about 5 bills a second.
7. Illustrative numbers: $1m of purchases a day, 90 days to pay, paid early on day 10, fee 1.5%
   ($98.50 per $100; about 6.8% a year for 80 days early). One `NUM` object; a test keeps the text in step.
8. "The bank disappears": the bank fades into an empty lot with the far city behind it. That patch
   (`site/img/bank-gone.png`) is cut from the painting itself by `pipeline/art/make_bank_gone.py`
   (sky, skyline and pavement moved around), so no Figma AI credits were used. It is a stopgap: repainted
   art with a proper empty-lot version of the street would look better.
9. "The factory turns red": a red wash on the brick walls only (an outline-style dashed border looked
   like UI and was dropped).
10. Step 4 always shows falling bills: the stream's bills in flight fall, topped up to at least 14 so the
    snap reads even if the reader scrolled fast. They settle flat on the street.
11. Greensill line: "This happened in March 2021, when Greensill Capital collapsed and the funds that paid
    suppliers early were frozen." (Credit Suisse froze its supply chain finance funds on 1 March 2021;
    Greensill Capital filed for insolvency on 8 March.)
12. Phones: per-step camera framing (shop + tower; tower to factory; bank + factory), picture above the
    card; the first screen sits the street on the bottom edge with sky and headline above.
13. Reduced motion: no moving bills, springs or camera moves; each step shows its finished state.
14. No controls (sliders/buttons) in the story: scroll is the only input, as agreed.

### 2 Dec 2026: new art direction under test, magazine-cutout collage
15. The owner rejected the AI gouache art (see the rejected list). Direction under test: magazine-cutout collage.
16. No real magazine pages (copyright). Instead: public-domain photos from the Library of Congress (Detroit Publishing
    Company, about 1900–1915, "no known restrictions on publication") made to look cut from a magazine. The money is
    1860s Waltham Bank note proofs, so modern currency reproduction rules don't apply. Sources: `assets/collage-sources/SOURCES.md`.
    Wikimedia Commons rate-limited this environment, so everything came from loc.gov.
17. Treatment (`pipeline/art/make_collage.py`): hand-traced outline, rough scissor edge, white paper margin, ink on aged
    paper, light halftone and grain. Laid on a paper desk with torn coloured paper (butter-yellow sun, faded blue strip,
    grey street) and typed labels on taped paper strips. Green stays reserved for money.
18. Headline stays in clean type for the three-second rule; one ransom-note clipping ("late.") as the accent.
19. Money piles become heaps of cut-out notes in front of the building (a facade can't "fill up" like the painted tower).
20. The test page has a switch between smooth motion and a stop-motion feel (12 frames a second, paper "boils"), for the
    owner to choose. Smooth is the default, as the motion rules say.
21. Test covers the first screen and step 1 only: `prototypes/collage-test.html`.

### 2 Dec 2026: second collage test, punk zine
22. Owner liked the collage far more than the paintings but wants it more dynamic, in the spirit of punk-zine cut-out
    animation (they named Spider-Punk from the Spider-Verse films as the feeling). We take the broad genre, nothing from
    the film itself.
23. Treatment (`pipeline/art/make_punk.py`, same sources): photocopy contrast with coarse halftone, a flat riso colour
    plate printed out of register, wide torn white margins. Colour carries meaning: the company is loud pink, the bank
    cobalt, the shop yellow; the supplier stays plain photocopy so it can turn red when it runs out of cash. Notes are
    photocopied in green, still the only green.
24. Motion: every cutout jitters on its own choppy frame rate (6–12 a second); pieces slam in when their step arrives;
    notes flip between poses rather than smoothly; drawn on twos (12 a second). This bends "slow, steady, never
    frantic", so the guard rails are: one money stream per step, along a scribbled marker arrow that draws itself
    first, at an unhurried pace. Reduced motion turns all of it off.
25. Headline: ransom-note lines (serif clipping, "MONTHS LATE." huge on pink, typewriter on yellow, "UNTIL THEY DON'T."
    white on black), each line one clipping so it still reads in three seconds. Labels in marker on white stickers.
26. Test: `prototypes/punk-test.html` (first screen and step 1). The calmer `collage-test.html` stays for comparison.

### 2 Dec 2026: the opening story rebuilt in the punk-zine style
27. Owner loved the punk test, so `site/` now uses it for the whole opening story. The gouache art is gone from
    `site/` (it stays in `assets/` and `prototypes/` for the record); the "bank gone" patch script was deleted.
28. Step 2's held-back payment is a dotted arrow with a red marker X and the scrawl "not paid until day 90!".
    The heap grows as the counter ticks (notes pop onto it; the customer arrow is gone, so only the heap/counter move).
29. Step 4: the bank cutout is ripped off the page (lifts, turns, flies off in stepped frames), leaving torn margin
    scraps and tape (`bank-residue.png`). The bank's half of the arrow goes with it; the factory's half droops. Notes
    in flight (at least 10) fall and lie on the street. The factory's heap drains and the cutout swaps to a red-plate
    print (`factory-red.png`), with an "OUT OF CASH" stamp.
30. Pieces slam in on their step: shop+tower (1), tower (2), bank (3), factory (4). Everything slams in on load.
31. Shadows are built by compositing, not canvas `filter`, so they work in Safari too.

### 2 Dec 2026: scope
32. The owner wants Float as deep as Ripple. `ROADMAP.md` maps Ripple's parts (collectors, daily Action, AI work
    queue with code checks, review page, event life cycle, many pages, share images, tests) onto Float in five phases:
    SEC numbers + ranking; company pages; reading footnotes (AI); trouble watch; the rest of the site.
33. Owner's answers (2 Dec 2026): cover the **S&P 500**; **code only** for now (no scheduled AI session yet);
    **plan for foreign filers** (collectors share one company-record shape; `companies.json` names each company's
    collector).
34. S&P 500 list: Wikipedia's constituents table (it carries SEC CIKs), saved to `data/seed/companies.json`
    (503 rows, 500 companies after share classes collapse). Refresh with `python -m pipeline seed-sp500`.
35. SEC refuses automated requests without a contact email in the User-Agent (tested: 403 "Undeclared Automated
    Tool"). The pipeline reads it from `SEC_USER_AGENT` (a GitHub secret in the Action). No email is in the repo.
36. Annual figures only from annual reports (10-K, 10-K/A, 10-KT); flows must cover 350–380 days; balances at the
    fiscal year end; the latest filing wins for a re-reported period. Fiscal years = end dates of annual cost of
    sales or revenue.
37. Float = payables beyond 30 days of cost of sales (never below 0). Ranking sorts by float in dollars.
    Financials are left out (no cost of sales; payables mean something else); so are companies missing payables or
    cost of sales, or whose latest annual figures are over two years old. Each left-out company is listed with why.
38. Broader fallback tags are kept but marked (e.g. "includes accrued liabilities"); the site will show the mark.
    Every tag containing "SupplierFinance" is stored, so exact tag names can be verified against live data
    (`python -m pipeline concepts-report`) before the site relies on them.
39. Daily collect checks SEC's small submissions file first and only re-reads company facts when a new 10-K/10-Q
    arrived. Daily Action at 06:41 UTC, fails loudly (GitHub emails the owner) if any company fails.

### 2 Dec 2026: first real run (500 companies, 0 failures, about 6 minutes)
40. Verified supplier finance tags in live data: `SupplierFinanceProgramObligation` (72 companies),
    `SupplierFinanceProgramObligationCurrent` (48), and roll-forward tags `SupplierFinanceProgramObligationIncrease`
    and `SupplierFinanceProgramObligationDecreaseSettlement` (~95). 97 ranked companies show a bank program.
41. Some companies tag a small, unrelated amount with the main cost-of-sales tag (Caterpillar: $49m against $67.6bn
    revenue, giving 66,802 days to pay). Rule: cost of sales must be 20–150% of revenue, else the next tag is tried.
42. Many large companies (RTX, FedEx, Starbucks, Thermo Fisher) only tag cost of sales split by product/service,
    which SEC's company facts leave out. Fallback: total operating costs (`CostsAndExpenses`), marked; it makes
    days to pay run low, never high. A later phase can parse full filings for the split figures.
43. Left out with reasons: financials (76), no payables or cost of sales in the feed (50), no recent usable year in
    the feed (31, e.g. GM), health insurers (4: payables are medical claims), days to pay over a year (1: Omnicom-type
    pass-through). Ranked: 338.
44. Year-end balances cite the 10-K (10-Qs repeat last year-end's balance; the latest filing used to win).

### 2 Dec 2026: owner feedback on phone (readability, empty first screen)
45. Background: clean flat off-white (#f7f5f0). The speckled photocopy paper texture is gone (owner found it hard to
    read on). The punk look stays in the cutouts, the colour plates and the big headlines.
46. Type: Inter for everything people read (cards, ranking rows, buttons, notes, sources), bigger and darker
    (muted text #3d3a34, small text 14–15px). Anton and Libre Caslon only for headlines and big numbers; Permanent
    Marker only for short building labels and one scrawl. The typewriter font (Courier Prime) is dropped.
47. Phone first screen: a wide street can't fill a tall phone at a useful size, so on portrait screens the cutouts are
    re-stacked into a poster (shop and bank in front, tower behind, factory raised at the back right), sized to the
    space under the headline, and the headline + poster are centred together. Scrolling to step 1 slams the pieces
    into their street positions. Desktop is unchanged.
48. Page background: black (#0e0e0e), owner's choice after trying flat off-white. Hard shadows turn to colour
    (blue/pink) since black on black vanishes; the street is charcoal; "UNTIL THEY DON'T." moves from black to red;
    story cards and ranking name clippings stay white paper with dark text; reading text elsewhere is light on dark.

### 2 Dec 2026: maximal collage pass (owner: "more crowded, pops more, more differentiation between styles")
49. Crowded backdrop painted behind the street: torn newspaper scraps with supply-chain-finance headlines
    ("SUPPLIERS SQUEEZED", "NET 90", "PAST DUE", "CASH IS KING"), halftone dot fields (pink, blue, yellow), torn
    violet/orange/cobalt scraps, hazard tape, rubber stamps, marker zigzags, sparks, a faint "$$$". Palette widened
    with orange, violet and cyan. Green is still only money; red still only trouble.
50. Each building printed with its own screen so they read as clipped from different magazines: shop coarse dots,
    tower fine dots, bank engraving-style line screen, factory very coarse dots. Each cutout gets an out-of-register
    colour "misprint" behind it (shop pink, tower cyan, bank orange, factory yellow) instead of a black shadow.
51. Ransom-note lettering: "MONTHS LATE." and "their suppliers' money" cut letter by letter from six clipping styles;
    the first headline line word by word. Words never break across lines. The h1/h2 carry the plain sentence as
    aria-label for screen readers. A torn black backing sits behind the headline so it stays readable on the crowd.
52. The four building labels are four different clippings (ransom letters, pink Anton, blue italic serif, yellow
    marker). Story cards stay plain white with Inter text (readability), now with a double pink/cyan offset shadow.
53. Owner: the maximal pass was too hard to read. Rule from now on: **crowded picture, calm reading.** The collage
    backdrop stays but sits behind a dark wash (40%) so it reads as texture; the newspaper scraps carry no small
    fake text (only a headline word and grey bars). Headlines are whole clippings, one style per line (letter-by-letter
    ransom lettering removed); building labels are clean clippings in four different styles. The yellow sun is drawn
    in front of the wash so it stays bright.
54. Owner isn't fond of the pink/yellow/blue riso palette. Colours are now swappable: six palette slots (c1 company,
    c2 bank, c3 sun/shop/highlight, c4–c6 backdrop and misprints) as CSS variables, and the cutouts' colour plates are
    separate masks (`*-plate.png`) tinted in the browser. Money green and trouble red (#ff2e2e) are fixed. Five
    palettes to compare: Riso, Hazard tape, Acid night, Faded print, Black/white + orange. A temporary picker on the
    page switches between them (remembered per browser); remove it once the owner chooses.
55. Owner: too bright, too little texture, plain areas. Changes: all five palettes deepened to dusty "printed ink"
    versions; trouble red softened to #e0352b. A print-grain texture (specks, paper fibres, blotches; generated in the
    browser) is multiplied over every cutout, scrap and headline/label clipping. The black gets scuffs (dust,
    scratches, mottling) and is filled with layered dark torn paper, dim newsprint and corrugated card. The street has
    asphalt grain, cracks and worn lane paint. The headline sits on dark torn paper, not flat black. Reading cards and
    ranking text stay untextured.
56. Style freeze (2 Dec 2026): the owner no longer loves the look and recognised the same endless-tweaking loop as
    Ripple's map. Decision: stop visual iteration for now. Build the substance (phase 2 company pages, history,
    method page) in plain, neutral styling. Return to the look once, later, with reference images the owner collects
    (or an illustrator's brief). The temporary palette picker stays until then. The scroll-story mechanics are kept
    whatever the final art is.

### 2 Dec 2026: what Float is (owner, after the signature-feature test)
57. Float shows the whole supply chain finance cycle, stage by stage, for any company, and how efficiently each stage
    runs: customers pay (days to collect), stock (days of stock), company pays supplier (days to pay), bank pays
    supplier early (program), company repays the bank, and the whole cycle (cash conversion cycle). The animated money
    moving between cutouts (punk test) is the product; the tool (rankings per stage, sources) sits underneath. None of
    the four widget-style signature ideas (prototypes/signature-test.html) was liked.
58. Stage 5 checked on real data: "days the bank waits" = average program obligation (start and end of year) ÷
    amount repaid in the year (`SupplierFinanceProgramObligationDecreaseSettlement`) × 365. Usable for 93 companies
    (91 with a prior-year balance). Median 89 days (10th–90th percentile 40–151). Confirmed vs repaid agree within 25%
    for 87 of 91, so the roll-forwards are consistent. Examples: HP repaid $42.9bn in FY2025, bank waits ~71 days;
    Walmart ~53; P&G ~123; Target ~101 (longer than its 61 days to suppliers). One outlier (AutoZone 386 days) to
    review. Bank-level efficiency needs bank names from the footnotes (next data step).
59. Next build (fresh session): the cycle replay in the punk-test style, money speeds from each company's real
    numbers, stage labels with sources; then rankings per stage underneath.
60. Company pages built: `company.html?c=<CIK>` (linked from every ranking row). The street replays with that
    company's numbers: headline with its days to pay and money held; stages 1 customers pay (days to collect vs
    industry), 2 holds suppliers' money (counter ticks to its real days to pay, real dollars held, change on last
    year), 3 bank pays early (program size and share; only if it reports one), 4 repays the bank (new animation
    tower → bank, amount repaid, "~N days the bank waits"), and the whole cycle (cash conversion cycle vs industry).
    Engine: step numbers 5 and 6 added for company pages; the opening story is unchanged. `bank_days` and `scf_repaid`
    added to the export.
61. Owner: the riso palette read as a magazine. New look, "financial newsprint": cutouts in the style of financial
    papers and reports (WSJ, FT, Economic Times style; not their actual pages, which are copyrighted). Black and white
    newsprint everywhere; green only for money (notes, money arrows, falling numbers); red only for trouble (stamps,
    editor's red-pen circles, rising days to pay, "UNTIL THEY DON'T.", the factory in step 4). Buildings are plain
    black-and-white photocopies. The backdrop clippings (days-to-pay stock tables, slowest payers, ticker tape,
    Walmart's balance-sheet lines) are set from Float's own ranking.json, so no decorative number is invented. The
    palette picker, sun, coloured scraps and hazard tape are gone.
62. Owner: newsprint palette liked, but too crowded, hard to read, no sense of purpose at first glance. Changes:
    white newsprint paper page (#f3f0e8, soft grain, no dark speckles); backdrop cut to one days-to-pay table, one
    headline clipping, one ticker tape and one PAST DUE stamp; a newspaper masthead ("Float · The supply chain finance
    tracker · S&P 500 · from public SEC filings, updated daily"), a one-line purpose, and a "Look up a company" box on
    the first screen that opens the company page. Phone first screen hides building labels (shown from step 1).
    Open: the owner feels there's "no world" yet (Ripple has its globe). Not built; to discuss.
63. Prototype (owner's idea): Ripple's site structure (Now page, globe, world view, explore, company and event pages,
    weekly brief) run on Float's data. Ripple's code is in a private repo, so it is NOT copied into Float: the
    prototype lives outside git and is previewed privately. Only `pipeline/ripple_adapter.py` (Float data → Ripple's
    data format) is committed. Real: 338 companies with numbers and filing links, 26 events made from the latest
    filings (12 biggest stretches, 8 biggest bank programs, 6 biggest speed-ups). SAMPLE: which bank runs which
    program (8 big supplier finance banks as globe nodes). If the owner likes it, Float rebuilds the pieces it needs.
64. Ripple-like structure without Ripple's machinery (owner chose the lean version): one data file
    (site/data/ranking.json), no news collectors, AI queue, event life cycle or links web. Pages, all with a top menu
    (Now · Explore · How it works · Method): **Now** (index.html: masthead, purpose, lookup, live totals, and a
    "Latest changes" feed: newest annual reports first as Ripple-style cards — pays later / pays sooner / new report,
    with why it matters and who's affected), **Explore** (the ranking), **How it works** (story.html, the scroll
    story), **Method** (every formula and known gap), **company pages** (street replay + facts grid + ten-year
    days-to-pay chart, red = longer, green = shorter). Shared code in assets/site.js. A globe/world can be added later.
65. Float's form (owner's pick after the forms test): **the orbit**, in 3D, with the green cut-out bank notes as the
    objects. Core = **the funding pool** (banks' money for supplier finance), drawn as a beating mound of notes; its
    pulse is real (banks repaid ≈ $10k/second across the S&P 500 programs). Companies are stacks of notes orbiting it:
    radius and period = days to pay; stack height = money held. Arteries link the pool to companies with a program;
    notes travel out (early payment) and back (repayment) on each beat. "Pull the bank": the heart stops, notes fall,
    programme companies turn red. Day rings carry real due dates. Prototype: prototypes/orbit/ (three.js r128, CDN).
66. Orbit circulation (owner: "money floating in and out through the heart, back and forth, actually moving"):
    notes now travel continuously. Out: on each beat a surge of fluttering notes arches over the plane from the heart
    to companies with a program (weighted by program size). Back: a steady stream dips under the plane from companies
    to the heart (weighted by amount repaid). Every company, program or not, also sends notes drifting outward past
    its orbit to its own suppliers. Pull the bank: out/back notes fall, the supplier drift continues.
67. Owner: the circulation looked like "money splashing out", not a stream funnelling through. Rebuilt as fixed
    channels: the 30 biggest programs each get a visible pipe out of the heart (arching high over the orbit) and one
    back (curving under it). 14 notes per pipe move in single file at even spacing, all together, pulsatile: they
    lurch forward on each heartbeat and creep between beats. Random splashes and the supplier drift are gone.
    Companies not wired to the heart are faded so the streams read. Pull the bank: streams stop, pipes turn red.
68. Owner: the stream should flow continuously like blood (never stall; the beat only quickens it) and the notes must
    flutter. Each note now has its own material: it spins, tumbles and darkens edge-on; inside the heart money moves
    like a fluid (fast through narrow passages, slow eddies in the chambers). Pipes between heart and companies removed:
    a steady fluttering jet out of the aorta to companies, a steady return into the veins.
69. Owner rejected code-built heart shapes ("glass clump"). The heart is now a real anatomical model: CC0 hand-made
    heart from opengameart.org/content/human-heart (an NIH model was rejected: AI-generated). make_heart.py rebuilds it
    as hollow blown glass (open vessels, coronary arteries, vena cavae, pulmonary veins), shipped as heart.b64.txt.
    Drawn with a studio-reflection glass shader in black and white. Owner still not happy; open questions: compare to
    the owner's glass-heart reference photos (rendered stills look richer than live WebGL), the scene around the heart
    is busy, and glossy 3D may clash with the newsprint style. Money path inside still fits the old shape, not the
    model's chambers. Idea offered, not built: an in-page tuning panel (sliders) so the owner can tune without usage.
70. Hidden tuning panel in the orbit (owner's request): press T or add `#tune` to the address. Sliders for flow speed,
    number of notes, flutter, glass darkness, heart size and beat rate (default 63 bpm). Values stay in that browser;
    "Copy values" copies them as text so the owner can send them back to be baked in as defaults.
71. Owner hates the glass heart; brainstorm: glass can't read as glass on newsprint, the gloss fights the flat style,
    notes inside turn it to mush, the scene has no focal point. Trying two options side by side (switch in the bottom
    bar, Glass kept for comparison): **Engraved**: the same CC0 heart drawn as a newspaper engraving (paper-white,
    black hatching that follows the light, crossing as it darkens, ink outline; no notes inside; red when the bank is
    pulled); "Engraving lines" slider added. **No heart**: the centre is a pile of notes with the real total over it
    ($74bn in 95 programs from ranking.json); money flows off the top and back into its sides; pulling the bank
    slumps the pile and turns it red; title becomes "The banks' money".
72. Owner picked the **engraved heart** (matches the palette). Orbit rebuilt as an old orrery engraving: companies are
    engraved globes (same hatching as the heart, size = suppliers' money held, ticker set beside the big ones); those
    with a bank program are fully inked and turn red when the bank is pulled, the rest are faint grey and smaller.
    Each orbit is tilted on its own plane; rings cut to 30/60/90/180 days as fine solid lines; each beat sends a faint
    ripple out across them; time runs faster (8 days/s, "Orbit speed" slider). Money: no more loose notes. The 24
    biggest programs each get a fine green path out of the aorta (arching over) and one back into the veins (under),
    with notes in single file along them, never stopping, quickening on the beat. Pull the bank: paths turn red and
    their notes drop.
73. Owner: still flat, everything on one plane. Each of the 10 industries now orbits on its own plane (spread over the
    sphere like an atom's shells), with one faint ring per industry at 90 days so the planes read; the flat day rings
    stay as the reference. "Orbit planes spread" slider (0° = all flat, default 60°). Hover shows the industry.
74. Owner: globes bunched at the bottom, and a diagonal plane cut through everything. Causes: the orbits were centred
    4.6 units below the heart, and the flat day rings formed the plane. Now the orbits centre on the heart; the day
    rings (30/60/90/180) are circles that always face the viewer (a sphere's outline), labelled on top; beat ripples
    face the viewer too; industry planes spread evenly over the sphere; fit zoom widened for the 3D shell.
75. Owner: pulse not visible enough, globe engraving hard to see, wants red for slow payers ("a failed organ").
    Beat: the heart squeezes ~13% and its ink darkens on each contraction; the ripple is stronger and swells each
    globe as it passes ("Beat strength" slider). Globes: about half as many hatching lines, bolder, so they read at
    small sizes. Trouble: companies paying suppliers 20+ days later than the year before (`stretch`, 20 of 334) are
    engraved in red with a red ring and a weak, irregular twitch out of step with the heart; ticker in red; hover
    says by how much ("Red if paying later by" slider). A key under the intro explains inked / grey / red / size.
76. Owner: too crowded and overstimulating. Only companies with a bank program (95) and the red ones are shown; the
    other ~220 are hidden ("Companies with no program" slider brings them back, and the key's "No program" entry with
    them). Money paths cut from 24 to the 12 biggest programs ("Money paths" slider, 0–24). Industry rings fainter.
77. Owner: keep only the engraved heart. Glass shader, studio reflections, notes inside the heart, the no-heart pile and
    the look switch are removed. Owner then handed over full control to keep improving (check-ins only). First round:
    newsprint paper grain behind the scene; shorter intro; a live counter "Repaid to the banks since you opened this
    page" ticking at the real rate (scf_repaid over a year ≈ $9,620/s, $303bn a year), turning red and stopping when
    the bank is pulled; tap a globe on phones (a short press without dragging picks it); usage hint line.
78. Focus a company (click or tap; × or Esc to leave): the rest of the scene fades toward paper; its orbit is drawn as
    a solid line in its plane (red if in trouble) with last year's orbit dashed, so a stretch shows as the orbit
    moving outward; only its own money path shows (a spare path is used if it isn't among the biggest programs). The
    card says it in plain words and adds a small chart of days to pay from its annual reports (history in
    ranking.json; last segment red if longer, green if shorter) and a link to the SEC filing.
79. Pull the bank as a moment: a red newsprint headline "The bank pulls out." with real numbers ($74bn of early
    payments stop; suppliers of 95 companies back to the full term, 9 to 156 days; repayments of ~$9,620 a second
    stop); the heart sags as it stops; a heartbeat trace (ECG) under the counter beats lub-dub and goes flat red.
    Phones: intro shrinks to title, counter, trace and key ("About" button opens the full text), the scene sits lower,
    zoom buttons hidden (pinch), the headline sits above the controls.
80. "Find a company" box (ticker or name, any of the 334, even one hidden for having no program): focuses it and the
    camera turns to face it. "Setting the type…" shows while the heart model loads. On phones the box is inside About.
81. Engraving refined: about twice as many, thinner lines that bend with the surface (a normal term in the line
    phase) so they wrap the form; more white paper in the light; thinner outline. Globes use half the line density
    so they keep the same look. Heart drawn ~25% larger by default.
82. Guided tour ("Take the tour", "Tour" on phones; arrows/Esc work): six steps, every number from ranking.json —
    the banks' money (95 programs, $74bn, out over the top / back underneath); Walmart (43 days, close and fast);
    Procter & Gamble (137 days, wide and slow; bank waits ~123 days); Dell (red: 33 days longer, dashed = last year);
    pull the bank (the headline text); "That's Float" (where the data comes from). The camera zooms and turns to each.
83. Year slider (bottom right, "Play" steps a year every 1.6 s): fiscal 2014 to the latest reports (a year ending
    Jan–Jun counts as the year before). Each globe eases to that year's days to pay; companies with no report that
    year shrink away; red = 20+ days longer than the year before (e.g. 20 in fiscal 2020, 22 in 2021). The focused
    company's dashed ring is the year before the one shown, and its card adds "Fiscal 2020: 118 days (+4)". Caveat
    shown in the panel: bank programs only had to be disclosed from 2022, so the money paths show today's programs.
    Card, tour and headline stack above the panel at any height.
84. Each industry ring is named (small grey caps at its highest point; fades when a company is focused); key adds
    "Each industry orbits on its own ring". Checked with reduced motion on: everything holds still, no errors.
85. Less news app, more instrument (owner's phone feedback, 3 Dec). Removed: "Pull the bank" (its purpose wasn't clear),
    its headline and tour step, the live repayments counter and ECG, drop shadows. The title block is smaller (lede
    hidden on phones behind About). Play/Pause are drawn SVG icons, not emoji. Finding or tapping a company now flies
    the camera to its globe and follows it; its orbit is drawn as a bold ink line (red if in trouble) with a heavier
    stroke trailing behind the globe, last year's orbit dashed. Its numbers sit in a side panel (docked right on
    desktop, a sheet above the year bar on phones). Desktop hover shows a small label by the cursor. The camera frames
    the scene in the free space between title, panel and controls, so phones have no empty band above the orbit.
    Find box text is 16px on phones so iOS doesn't zoom. Tour is five steps.
86. Purpose first (owner: "the purpose still isn't conveyed at first glance"; didn't understand the bar at the bottom).
    Title is now the question the page answers, "How long big companies make their suppliers wait", with a plain
    two-sentence explainer visible on phones too, and "Tap a globe to see one company." The year slider and Play bar
    were removed; a company's history stays in its panel's chart (year logic kept in code, fixed at latest reports).
87. The search box is always visible on phones too (owner liked it always being there), under the explainer, full
    width; the phone Find button is gone (controls: Fit, Tour, About).
88. While a company is open the search box (and on phones the explainer and key) steps aside; it comes back when the
    panel closes: a bigger boxed ×, Esc, or a tap/click anywhere outside the panel. The box clears after a search.
89. The orbit gets a job: an early warning (owner chose direction 1 of: early warning / hidden funding / Ripple's money
    twin). Question as the title: "Which big companies are paying their suppliers later?" Explainer: paying later is
    often one of the first things a company does when cash gets tight, though some do it because they can (true of
    e.g. Microsoft, Oracle: so red is "a warning sign, not proof of trouble", said in the panel). The answer is up
    front: a "Slowing down most" list (20 companies, +days vs a year ago; a chip strip on phones), each tappable.
    Panel adds "Slower N years in a row" from the filing history. Tour reframed: Coherent (red, 3 years running),
    Microsoft (slower isn't always trouble), Walmart (close in = paid fast), the banks' heart, your turn.
90. The scene explains itself, like an engraved anatomy plate (owner: convey why the heart and globes are there without
    sending people to About, without crowding). On a first visit four italic captions with thin leader lines appear
    one at a time (~3.6 s each), pointing at the real things: the heart (cash flowing out to suppliers), Walmart's
    globe with its orbit drawn (one lap = one payment cycle, 43 days), Coherent (red = a warning sign, +74 days), a
    green path (banks paying suppliers early). Then they shrink to numbered markers beside each thing; hover or tap
    brings a caption back. Any tap skips; returning visitors (localStorage) see only the markers. "Explain" replays
    it. The step-by-step tour was removed.
91. The heart is unmistakably the banks (owner: that message wasn't landing; the numbered markers felt off; the heart
    caption jittered). An engraved ribbon under the heart reads "THE BANKS · pumping money to suppliers", drawn on top.
    On every beat, each company wired to the heart gets a green ring when the money arrives, so you can see the banks
    keeping them going. Intro captions reordered (the banks are the heart; green is the banks' money; each globe is a
    company; red is a warning sign), each placed on a fixed side and eased, so they no longer jump. Markers removed.
    Explainer adds "The heart is the banks, pumping money to suppliers."
92. Removed the "THE BANKS" ribbon under the heart (owner: saying it in the explainer up front is enough).
93. The orbit moves into the site as `site/watch.html`, "Watch" on every page's menu (after Explore). It reads the
    site's daily `data/ranking.json`; heart mesh in `site/assets/`, notes in `site/img/notes/`, the heart builder in
    `pipeline/art/`. The page keeps its own newsprint look with a small menu above the title; each company panel links
    to its full company page. Owner gave authority to merge to main directly; work continues in the repo.
94. The Watch page is the whole site (owner: the other pages felt like a copy of Ripple; "that's really the only thing
    I want"). It is now `site/index.html`; the Now, Explore, story, method and company pages, their scripts, styles and
    the punk cutout images were removed (recoverable from git history). The page's menu and its company-page link went
    with them. The daily pipeline still writes `site/data/ranking.json`, which the page reads. Site tests now check the
    files this one page loads. Note: `pipeline/art/make_punk.py` still builds the old cutouts if run; it's unused.
95. The single page gets an app bar again (owner: "I do want it to look like an actual website or app, not just a
    feature"): a black bar with the Float wordmark and a small orbit mark, "Supplier payment watch · S&P 500 · from SEC
    filings", and the data date from ranking.json's `generated`. Everything fixed below it is offset by `--bar`.
96. Three features on the single page (owner picked them from a shortlist):
    - Each company has its own address (`#WMT`), and so do the banks (`#banks`). Opening one from a link skips the
      intro. The panel has a "Copy link" button, which uses the share sheet on phones.
    - "Against its industry": the sector's median days to pay and median yearly change, then a verdict ("slowing on
      its own" vs "its whole industry is slowing too"). Sector medians use every company on the page.
    - The heart is real data: the supplier finance obligations companies have reported since ASU 2022-04 (already in
      ranking.json as `scf`, with history). The headline gives the total and its change over a year, counting only
      companies with both years. Tapping the heart opens "The banks": the biggest programs and the fastest-growing
      ones (at least $100m a year earlier), each opening its company. Company panels add the program a year earlier
      and its share of the company's supplier bills. Bank growth isn't coloured red: more bank money isn't trouble in
      itself.
97. Removed the Explain and About buttons (owner: About did nothing useful and Explain felt redundant). The intro captions
    still play once on a first visit. On phones the Fit button sits at the right, just above the "Slowing down most"
    strip, which now runs along the bottom.
98. Five more features on the single page (owner: "go ahead with all 5"):
    - List tabs: Slowing, Slowest, Bank programs, Speeding up (5+ days faster), Following, Due soon. The chosen tab is
      remembered in the browser.
    - An industry filter: other industries' globes, rings and money paths leave the scene, and every list narrows to
      that industry.
    - Follow: kept in localStorage (`float-follow`, a snapshot of the filing date and days to pay). When a followed
      company has a new filing, the Following tab gets a red dot and opens first. The list and the panel say what
      changed, and opening the company marks it seen. No accounts or email: that needs a server.
    - Next annual report: estimated as the fiscal year-end plus one year, plus that company's own filing lag
      (clamped to 20–120 days). "Due soon" lists reports from 30 days overdue to 8 weeks ahead.
    - Replay 10 years: steps fiscal 2015–2024 and then the latest year, one every 1.3 s, with the year shown large.
      Pressing it again stops it.
    Compare-two-companies, also on the shortlist, was left for later.
99. GitHub Pages: `.github/workflows/pages.yml` publishes `site/` on pushes to main that touch the site, after
    every Daily collect run, and by hand. Turning Pages on (Settings → Pages → Source: GitHub Actions) has to be done
    by the owner; this session can't reach that setting. Pages on a private repo needs a paid GitHub plan, so on
    the free plan the repo must be public.
100. Daily collect had never succeeded: the `SEC_USER_AGENT` secret isn't set, so all 500 companies failed. It still
    re-exported, stamping a new "generated" date on unchanged data. Fixed: when no company could be checked, the
    site data is left alone. The 3 Dec stamp was put back to 2 Dec, when the data was actually collected.
101. The README was rewritten for visitors: live link, two screenshots of the live site (`docs/`), how to read the
     page, the features, every formula with its source, what is left out, how it updates itself, and how to run it.
     The repo went public (owner's step, 4 Dec 2026) so GitHub Pages works on the free plan.
102. Sound, off by default (owner: "nothing annoying, just appealing"). A speaker button in the top bar turns it on,
     and the choice is remembered (`float-sound`); for a returning visitor it resumes on their first tap, because
     browsers allow audio only after one. All sounds are made with Web Audio, so there are no files: a low,
     lowpassed heartbeat on each lub-dub of the heart, a soft wooden tock when a company opens, and under it a
     quiet low hum when that company is red. It goes silent while the tab is hidden, and with reduced motion
     there is no beat, so no heartbeat.
103. Owner found no way to "click off" in the lists. Now tapping the open tab again goes back to Slowing, and
     tapping the open company in a list closes it. On short desktop windows the list also overlapped the zoom
     buttons, so its height is now fitted in `layout()` to end above them.
104. Correction to 103 (owner: tapping the open tab "just makes it go to the one before it"). The list can now be
     closed outright: tapping the open tab again closes it, and so does tapping empty space in the scene. Only the
     tabs stay, with none selected, and any tab reopens it. When a company is open, the first tap on empty space
     closes the company and the next closes the list. A closed list is remembered (`float-list` = "none").
105. New type (owner disliked Libre Caslon; picked two of six samples). Instrument Serif (regular weight, and italic
     for the captions) for the Float name, the headline, company names, the replay year and the loading line.
     Inter Tight 800 for big numbers and small headings. Inter stays for body text and the UI. Sizes went up a
     little, because Instrument Serif is narrow and light.
106. The body text looked bulky beside the light serif (owner). The cause: Inter loaded only weights 500–800, so
     the normal body text was drawn at 500. Regular 400 is now loaded, and every Inter weight dropped one step
     (800→700, 700→600, 600→500, 500→400). Inter Tight numbers and the serif are unchanged.
