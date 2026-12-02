"""Prototype only: write Float's data in the format Ripple's site reads (window.RIPPLE_DATA), so Ripple's pages can be
tried on supply chain finance. Ripple's code itself is private and is NOT part of this repo; the prototype that uses
this file lives outside git. Usage: python -m pipeline.ripple_adapter OUT_DIR/data/data.js

Real: companies, their numbers, filings, events made from those numbers.
SAMPLE (flagged is_sample, so Ripple's pages label it): which bank runs which company's program (needs the footnotes).
"""
import json
import sys
import zlib
from datetime import date

from . import config, seeds
from .export_site import build
from .state import all_companies

# GICS sector -> one of Ripple's seven layer keys (labels are renamed in the prototype's common.js)
LAYER = {"Information Technology": "memory", "Industrials": "packaging", "Utilities": "power", "Energy": "energy",
         "Consumer Discretionary": "batteries", "Materials": "materials", "Real Estate": "materials"}
STATES = {  # rough centres, enough to put a head office on a globe
    "Alabama": (32.8, -86.8), "Alaska": (61.2, -149.9), "Arizona": (33.4, -112.0), "Arkansas": (34.7, -92.3), "California": (36.8, -119.7),
    "Colorado": (39.7, -105.0), "Connecticut": (41.6, -72.7), "Delaware": (39.7, -75.5), "Florida": (27.8, -81.7), "Georgia": (33.7, -84.4),
    "Hawaii": (21.3, -157.8), "Idaho": (43.6, -116.2), "Illinois": (41.9, -87.6), "Indiana": (39.8, -86.2), "Iowa": (41.6, -93.6),
    "Kansas": (38.5, -97.6), "Kentucky": (38.2, -85.7), "Louisiana": (30.0, -90.1), "Maine": (43.7, -70.3), "Maryland": (39.3, -76.6),
    "Massachusetts": (42.36, -71.06), "Michigan": (42.3, -83.0), "Minnesota": (44.98, -93.27), "Mississippi": (32.3, -90.2), "Missouri": (38.6, -90.2),
    "Montana": (46.6, -112.0), "Nebraska": (41.26, -95.94), "Nevada": (36.17, -115.14), "New Hampshire": (43.2, -71.5), "New Jersey": (40.74, -74.17),
    "New Mexico": (35.1, -106.6), "New York": (40.75, -73.98), "North Carolina": (35.23, -80.84), "North Dakota": (46.8, -100.8), "Ohio": (40.0, -83.0),
    "Oklahoma": (36.15, -95.99), "Oregon": (45.52, -122.68), "Pennsylvania": (40.0, -75.2), "Rhode Island": (41.82, -71.41), "South Carolina": (34.0, -81.0),
    "South Dakota": (43.5, -96.7), "Tennessee": (36.16, -86.78), "Texas": (30.3, -97.7), "Utah": (40.76, -111.89), "Vermont": (44.5, -73.2),
    "Virginia": (38.9, -77.2), "Washington": (47.6, -122.33), "West Virginia": (38.35, -81.63), "Wisconsin": (43.04, -87.91), "Wyoming": (41.14, -104.82),
    "D.C.": (38.9, -77.04), "District of Columbia": (38.9, -77.04),
    "Ireland": (53.35, -6.26), "United Kingdom": (51.5, -0.12), "England": (51.5, -0.12), "Switzerland": (47.2, 8.5), "Netherlands": (52.37, 4.9),
    "Bermuda": (32.3, -64.78), "Canada": (43.65, -79.38), "Ontario": (43.65, -79.38), "Jersey": (49.19, -2.11), "Israel": (32.08, 34.78),
}
BANKS = {  # the big supplier finance banks; which company uses which is SAMPLE until the footnotes are read
    "bank_citi": ("Citi", (40.72, -74.01)), "bank_jpm": ("JPMorgan Chase", (40.76, -73.97)), "bank_bofa": ("Bank of America", (35.23, -80.84)),
    "bank_wells": ("Wells Fargo", (37.79, -122.40)), "bank_hsbc": ("HSBC", (51.50, -0.02)), "bank_santander": ("Santander", (40.42, -3.70)),
    "bank_mufg": ("MUFG", (35.68, 139.76)), "bank_bnp": ("BNP Paribas", (48.87, 2.33)),
}


def where(hq, key):
    place = (hq or "").split(",")[-1].strip()
    lat, lon = STATES.get(place, (39.5, -98.35))
    h = zlib.crc32(str(key).encode())
    return [round(lat + ((h % 100) - 50) / 160, 3), round(lon + (((h // 100) % 100) - 50) / 120, 3)]   # spread neighbours apart


def money(v):
    return f"${v / 1e9:.1f}bn" if v >= 1e9 else f"${v / 1e6:.0f}m"


def make(today=None):
    today = today or date.today()
    data = build(all_companies(), today=today)
    seed = {c["cik"]: c for c in seeds.load()}
    nodes, geo, links, events = {}, {}, [], []
    for bid, (name, ll) in BANKS.items():
        nodes[bid] = {"id": bid, "kind": "place", "name": name, "layer": None, "ticker": None, "country": None,
                      "notes": "Bank that runs supplier finance programs", "aliases": [], "filer": None}
        geo[bid] = list(ll)
    by_id = {}
    for r in data["companies"]:
        nid = "c" + str(r["cik"])
        by_id[r["ticker"]] = nid
        nodes[nid] = {"id": nid, "kind": "company", "name": r["name"], "layer": LAYER.get(r["sector"], "buyers"), "ticker": r["ticker"],
                      "country": "US", "notes": f"Pays suppliers in {round(r['dpo'])} days · holds {money(r['float'] or 0)} of their money",
                      "aliases": [], "filer": "sec"}
        geo[nid] = where(seed.get(r["cik"], {}).get("hq"), r["cik"])
        src = [{"quote": f"Accounts payable {money(r['payables'])}; cost of sales {money(r['cost_of_sales'])}.", "verified": True,
                "document_id": r["source"]["accn"], "url": r["source"]["url"], "doc_type": r["source"]["form"], "published_at": r["source"]["filed"]}]
        if r.get("scf"):
            bank = list(BANKS)[zlib.crc32(nid.encode()) % len(BANKS)]
            links.append({"id": f"link_{len(links) + 1:06d}", "from": nid, "to": bank, "type": "uses",
                          "what": f"supplier finance program, {money(r['scf'])} outstanding", "share": None, "confidence": "low",
                          "first_seen": r["source"]["filed"], "last_confirmed": r["source"]["filed"], "is_sample": True, "sources": src})
        r["_nid"], r["_src"] = nid, src
    # events: what changed in the latest filings
    def event(kind, sev, r, title, summary, extra_nodes=()):
        filed = r["source"]["filed"]
        age = (today - date.fromisoformat(filed)).days
        imp = [{"node_id": r["_nid"], "direction": "gains" if kind == "disruption" else "unclear", "exposure_score": 60, "path": [r["_nid"]], "path_links": [],
                "why": summary, "how_much": "high" if sev >= 4 else "medium", "timing": "now", "what_would_change_this": "Its next annual report.",
                "confidence": "high", "followups": {}}]
        events.append({"id": f"evt_{len(events) + 1:04d}", "title": title, "event_type": kind, "severity": sev, "started_at": filed, "status": "new",
                       "one_line": title, "stage": "active" if age < 200 else "fading", "last_seen": filed, "quiet_days": age, "resolved_at": None,
                       "resolved_note": None, "summary": summary, "affected_nodes": [r["_nid"], *extra_nodes], "biggest_unknowns": [],
                       "is_sample": False, "sources": r["_src"], "impacts": imp})
    cos = data["companies"]
    for r in sorted([c for c in cos if (c["stretch"] or 0) >= 15], key=lambda c: -c["stretch"])[:12]:
        sev = 5 if r["stretch"] >= 40 else 4 if r["stretch"] >= 25 else 3
        event("disruption", sev, r, f"{r['name']} now takes {round(r['dpo'])} days to pay its suppliers, {round(r['stretch'])} days longer than a year before.",
              f"From its {r['source']['form']} filed {r['source']['filed']}: its suppliers wait {round(r['stretch'])} days longer for their money, "
              f"and it holds {money(r['float'] or 0)} of it beyond a normal 30 days.")
    for r in sorted([c for c in cos if (c["scf"] or 0) >= 2e9], key=lambda c: -c["scf"])[:8]:
        bd = f" The bank waits about {round(r['bank_days'])} days to be repaid." if r.get("bank_days") else ""
        event("new_contract", 3 if r["scf"] >= 5e9 else 2, r, f"{r['name']} runs a {money(r['scf'])} supplier finance program.",
              f"A bank pays {r['name']}'s suppliers early and {r['name']} repays it later.{bd} Which bank: not yet read from the filing (SAMPLE on the map).")
    for r in sorted([c for c in cos if (c["stretch"] or 0) <= -15], key=lambda c: c["stretch"])[:6]:
        event("capacity_change", 2, r, f"{r['name']} now pays its suppliers {abs(round(r['stretch']))} days sooner.",
              f"From its {r['source']['form']} filed {r['source']['filed']}: days to pay fell to {round(r['dpo'])}.")
    return {"generated_at": today.isoformat() + " (Float prototype)", "contains_sample_data": True, "nodes": nodes, "links": links,
            "events": events, "unnamed": [], "geo": geo}


if __name__ == "__main__":
    out = sys.argv[1]
    d = make()
    with open(out, "w") as f:
        f.write("// Float prototype data in Ripple's format (pipeline/ripple_adapter.py).\nwindow.RIPPLE_DATA = " + json.dumps(d, indent=1) + ";\n")
    print(f"{len([n for n in d['nodes'].values() if n['kind'] == 'company'])} companies, {len(d['links'])} links (sample), {len(d['events'])} events -> {out}")
