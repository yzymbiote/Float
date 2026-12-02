# data/

Empty for now. The SEC pipeline (next build step) will write here:
- `data/raw/` cached SEC company facts (git-ignored, cached in the GitHub Action);
- small, committed JSON files with each company's days to pay, amounts and supplier finance
  program disclosures, each number carrying its source (company, filing, period).
The site reads its own copy from `site/data/`.
