# pipeline/

Python code that prepares Float's data and art. No build step for the site itself.

- `art/make_bank_gone.py`: builds `site/img/bank-gone.png`, the bank painted out of the street
  (used in step 4 of the scroll story). Made only from the existing painting; rerun it if
  `assets/gouache3d.jpg` is replaced. `python pipeline/art/make_bank_gone.py`
- Next: the SEC EDGAR collector (company facts: accounts payable, cost of goods sold,
  supplier finance program obligations), run by a scheduled GitHub Action, like Ripple.
