"""Punk-zine cutouts: the site's art (site/img/punk/) and the style test (prototypes/punk/).

Same public-domain sources as make_collage.py (assets/collage-sources/), pushed further:
photocopy contrast (coarse halftone + crushed blacks), a flat riso colour plate printed slightly
out of register, torn edges with a wide, uneven white margin.
Run: python pipeline/art/make_punk.py            (site art)
     python pipeline/art/make_punk.py --test     (prototype copy)
"""
import math
import random
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

sys.path.insert(0, str(Path(__file__).parent))
from make_collage import OUTLINES, SRC, rough  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / ("prototypes/punk" if "--test" in sys.argv else "site/img/punk")
WIDTH = {"shop": 700, "tower": 660, "bank": 860, "factory": 880}
# riso plates: the company gets the loud pink, the bank cobalt, the shop yellow; the supplier stays plain photocopy
PLATE = {"shop": (255, 232, 0), "tower": (255, 72, 176), "bank": (0, 120, 191), "factory": None, "factory-red": (255, 78, 58)}
SHIFT = {"shop": (9, -6), "tower": (-10, 7), "bank": (8, 8), "factory": (0, 0), "factory-red": (-9, 6)}
SOURCE = {"factory-red": "factory"}   # variants reuse another picture
PAPER = (250, 248, 242)


# each building printed with its own screen, so the cutouts look clipped from different magazines
SCREEN = {"shop": ("dots", 9, 15), "tower": ("dots", 6, 45), "bank": ("lines", 6, 0), "factory": ("dots", 11, 0)}


def line_screen(g, pitch=6):
    """Engraving-style line screen: horizontal lines, thicker where the photo is darker."""
    w, h = g.size
    out = Image.new("L", (w, h), 255)
    d = ImageDraw.Draw(out)
    for y in range(0, h, pitch):
        for x in range(0, w, 2):
            t = (1 - g.getpixel((x, min(h - 1, y + pitch // 2))) / 255) ** 1.05 * pitch * .9
            if t > .4:
                d.rectangle((x, y + pitch / 2 - t / 2, x + 2, y + pitch / 2 + t / 2), fill=0)
    return out


def xerox(gray, pitch=7, angle=45, screen="dots"):
    """Photocopy: crushed blacks, blown highlights, a coarse screen (dots or lines) in between."""
    g = ImageOps.equalize(ImageOps.autocontrast(gray, cutoff=2))
    g = g.point(lambda v: int(255 * min(1, max(0, (v / 255 - .04) / .8)) ** .85))
    w, h = g.size
    if screen == "lines":
        solid = g.point(lambda v: 0 if v < 30 else 255)
        return ImageChops.darker(line_screen(g, pitch), solid)
    dots = Image.new("L", (w, h), 255)
    d = ImageDraw.Draw(dots)
    ca, sa = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    span = int(math.hypot(w, h)) + pitch
    for gy in range(-span, span, pitch):
        for gx in range(-span, span, pitch):
            x, y = gx * ca - gy * sa + w / 2, gx * sa + gy * ca + h / 2
            if 0 <= x < w and 0 <= y < h:
                r = (1 - g.getpixel((int(x), int(y))) / 255) ** 1.1 * pitch * .66
                if r > .5:
                    d.ellipse((x - r, y - r, x + r, y + r), fill=0)
    solid = g.point(lambda v: 0 if v < 30 else 255)          # crushed blacks print solid
    keep = g.filter(ImageFilter.FIND_EDGES).point(lambda v: 0 if v > 130 else 255)   # keep edges so buildings stay readable
    return ImageChops.darker(ImageChops.darker(dots, solid), keep)


def punk(name, seed):
    rng = random.Random(seed)
    src = SOURCE.get(name, name)
    im = Image.open(SRC / f"{src}.jpg").convert("L")
    pts = OUTLINES[src]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    pad = 40
    box = (min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad)
    crop = im.crop(box)
    scale = WIDTH[src] / crop.width
    size = (WIDTH[src], round(crop.height * scale))
    crop = crop.resize(size, Image.LANCZOS)
    local = [((x - box[0]) * scale, (y - box[1]) * scale) for x, y in pts]
    kind, pitch, angle = SCREEN[src]
    ink = xerox(crop, pitch=pitch, angle=angle, screen=kind)
    inner = Image.new("L", size, 0)
    ImageDraw.Draw(inner).polygon(rough(local, rng, step=8, wobble=2.5), fill=255)
    # wide, uneven torn margin
    outer = Image.new("L", size, 0)
    cx, cy = sum(p[0] for p in local) / len(local), sum(p[1] for p in local) / len(local)
    grown = [(x + (x - cx) / max(1, abs(x - cx)) * rng.uniform(10, 26), y + (y - cy) / max(1, abs(y - cy)) * rng.uniform(10, 26)) for x, y in local]
    ImageDraw.Draw(outer).polygon(rough(grown, rng, step=9, wobble=9), fill=255)
    outer = ImageChops.lighter(outer, inner.filter(ImageFilter.MaxFilter(15)))
    base = Image.new("RGB", size, PAPER)
    if PLATE[name]:
        plate = Image.new("RGB", size, PAPER)
        tint = Image.new("RGB", size, PLATE[name])
        m = ImageChops.offset(inner.filter(ImageFilter.MinFilter(5)), *SHIFT[name])
        plate = Image.composite(tint, plate, m)
        base = ImageChops.multiply(base, plate)
    inked = ImageChops.multiply(base, Image.merge("RGB", [ink] * 3))
    rgb = Image.composite(inked, Image.new("RGB", size, PAPER), inner.filter(ImageFilter.MaxFilter(3)))
    rgb = Image.composite(rgb, Image.new("RGB", size, PAPER), outer)
    rgb.putalpha(outer)
    rgb.save(OUT / f"{name}.png", optimize=True)
    if name == "bank":
        residue(outer, rng)
    return size


def residue(outer, rng):
    """What's left on the page when the bank is ripped off: torn scraps of its white margin, plus tape."""
    w, h = outer.size
    holes = Image.effect_noise((w // 10, h // 10), 90).resize((w, h), Image.BICUBIC).point(lambda v: 255 if v > 118 else 0)
    ring = ImageChops.subtract(outer, outer.filter(ImageFilter.MinFilter(41)))
    scrap = ImageChops.multiply(ring, holes)
    img = Image.new("RGBA", (w, h), PAPER + (0,))
    img.putalpha(scrap.point(lambda v: int(v * .92)))
    d = ImageDraw.Draw(img)
    for _ in range(3):   # strips of tape that stayed behind
        x, y = rng.uniform(.1, .9) * w, rng.uniform(.05, .3) * h
        d.polygon([(x - 34, y - 8), (x + 34, y - 14), (x + 36, y + 6), (x - 32, y + 12)], fill=(255, 232, 0, 190))
    img.save(OUT / "bank-residue.png", optimize=True)


def note(name, seed, height=150):
    """Bank note proof, photocopied in green: the only green on the page."""
    rng = random.Random(seed)
    im = Image.open(SRC / f"{name}.jpg").convert("L")
    l, t, r, b = im.point(lambda v: 255 if v > 70 else 0).getbbox()
    im = im.crop((l + 6, t + 6, r - 6, b - 6))
    w = round(im.width * height / im.height)
    im = im.resize((w, height), Image.LANCZOS)
    g = ImageOps.autocontrast(im, cutoff=2).point(lambda v: 0 if v < 90 else (140 if v < 170 else 255))
    col = ImageOps.colorize(g, (22, 92, 48), (226, 240, 214), mid=(98, 170, 110))
    mask = Image.new("L", col.size, 0)
    ImageDraw.Draw(mask).polygon(rough([(2, 2), (w - 2, 2), (w - 2, height - 2), (2, height - 2)], rng, step=10, wobble=2.5), fill=255)
    col.putalpha(mask)
    col.save(OUT / f"{name}.png", optimize=True)


def photocopy_paper(size=(512, 512), seed=5):
    """Off-white photocopy paper with toner specks; mirrored 2x2 so it tiles without seams."""
    rng = random.Random(seed)
    tex = Image.new("RGB", size, (244, 241, 233))
    d = ImageDraw.Draw(tex)
    for _ in range(420):
        x, y, r = rng.uniform(0, size[0]), rng.uniform(0, size[1]), rng.choice([.6, .8, 1, 1.4, 2])
        d.ellipse((x - r, y - r, x + r, y + r), fill=(rng.randint(150, 200),) * 3)
    n = Image.effect_noise(size, 14).filter(ImageFilter.GaussianBlur(.6))
    tex = ImageChops.multiply(tex, Image.merge("RGB", [n.point(lambda v: 225 + v // 9)] * 3))
    w, h = size
    full = Image.new("RGB", (w * 2, h * 2))
    full.paste(tex, (0, 0)); full.paste(ImageOps.mirror(tex), (w, 0))
    full.paste(ImageOps.flip(tex), (0, h)); full.paste(ImageOps.flip(ImageOps.mirror(tex)), (w, h))
    full.save(OUT / "paper.jpg", quality=85)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for i, n in enumerate(list(OUTLINES) + ["factory-red"]):
        print(n, punk(n, 20 + i))
    for i, n in enumerate(["note20", "note50", "note100"]):
        note(n, 30 + i)
    photocopy_paper()
