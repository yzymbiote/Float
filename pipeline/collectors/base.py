"""The shape every collector produces.

A company record:
  {"cik"/"id", "ticker", "name", "sector", "country", "source", "currency",
   "last_filing": {"accession", "form", "filed"},
   "years": [{"end": "2025-01-31", "start": "2024-02-01", "values": {measure: {"val", "tag", "note", "form", "filed", "accn"}},
              "scf_tags": {tag: val}}],                                    # newest first
   "collected_at": ISO date}
"""


class Collector:
    source = "base"

    def __init__(self, user_agent=""):
        self.user_agent = user_agent

    def latest_filing(self, company):
        """Cheap check: the newest relevant filing (so unchanged companies are skipped). None if unknown."""
        raise NotImplementedError

    def collect(self, company):
        """Full company record (see module docstring)."""
        raise NotImplementedError
