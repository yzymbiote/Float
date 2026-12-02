"""Turns public-domain photos into magazine-style paper cutouts for the collage style test.

Sources: assets/collage-sources/ (Library of Congress, "No known restrictions on publication";
see sources.json there). Output: prototypes/collage/*.png, transparent PNGs.

Each cutout: hand-traced outline (OUTLINES, in source pixels) -> rough scissor edge ->
white paper margin -> printed look (ink on aged paper, light halftone, grain).
Run: python pipeline/art/make_collage.py
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "assets" / "collage-sources"
OUT = ROOT / "prototypes" / "collage"

# outlines traced over a grid, in pixels of the downloaded 1024px JPEGs
OUTLINES = {
    "shop": [(124, 96), (880, 96), (880, 150), (872, 156), (870, 708), (126, 710), (126, 154)],
    "tower": [(214, 262), (300, 212), (345, 198), (400, 212), (452, 232), (510, 228), (607, 244),
              (607, 735), (528, 770), (528, 955), (240, 955), (240, 548), (214, 548)],
    "bank": [(100, 318), (150, 282), (270, 262), (300, 248), (306, 160), (345, 148), (382, 205), (395, 232),
             (470, 220), (560, 206), (650, 190), (700, 205), (820, 265), (905, 310), (952, 365), (954, 578), (100, 578)],
    "factory": [(100, 356), (290, 370), (292, 62), (322, 62), (322, 372), (400, 378), (425, 340), (455, 295),
                (480, 270), (482, 205), (500, 205), (500, 270), (740, 290), (742, 268), (756, 268), (766, 305),
                (768, 448), (905, 456), (905, 538), (100, 556)],
}
WIDTH = {"shop": 700, "tower": 640, "bank": 880, "factory": 900}   # output width in px (about 2x display size)
INK, PAPER = (28, 26, 24), (238, 230, 212)                          # printed ink, aged magazine paper
MARGIN_PAPER = (247, 243, 233)                                      # the white paper border left by the scissors


def rough(points, rng, step=10, wobble=1.8):
    """Subdivide a polygon and nudge each point: a hand scissor cut, not a vector path."""
    out = []
    for (x0, y0), (x1, y1) in zip(points, points[1:] + points[:1]):
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / step))
        for i in range(n):
            t = i / n
            out.append((x0 + (x1 - x0) * t + rng.uniform(-wobble, wobble), y0 + (y1 - y0) * t + rng.uniform(-wobble, wobble)))
    return out


def printed(gray, rng, pitch=5, angle=15):
    """Ink on aged paper with a light halftone screen and grain, like a magazine page."""
    g = ImageOps.autocontrast(gray, cutoff=1)
    g = g.point(lambda v: int(255 * (v / 255) ** 1.15))
    w, h = g.size
    # halftone: dots on a rotated grid, radius from darkness; mixed in lightly so detail survives
    big = Image.new("L", (w, h), 255)
    d = ImageDraw.Draw(big)
    ca, sa = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    span = int(math.hypot(w, h)) + pitch
    small = g.resize((max(1, w // 2), max(1, h // 2)))
    for gy in range(-span, span, pitch):
        for gx in range(-span, span, pitch):
            x, y = gx * ca - gy * sa + w / 2, gx * sa + gy * ca + h / 2
            if 0 <= x < w and 0 <= y < h:
                v = small.getpixel((min(small.width - 1, int(x / 2)), min(small.height - 1, int(y / 2))))
                r = (1 - v / 255) ** 0.8 * pitch * 0.62
                if r > 0.3:
                    d.ellipse((x - r, y - r, x + r, y + r), fill=0)
    mix = Image.blend(g, big, 0.35)
    noise = Image.effect_noise((w, h), 18).point(lambda v: 128 + (v - 128) // 2)
    mix = ImageChops.add(ImageChops.subtract(mix, Image.new("L", (w, h), 6)), ImageChops.subtract(noise, Image.new("L", (w, h), 128)))
    return ImageOps.colorize(mix, INK, PAPER)


def cutout(name, seed):
    rng = random.Random(seed)
    im = Image.open(SRC / f"{name}.jpg").convert("L")
    pts = OUTLINES[name]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    pad = 14
    box = (min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad)
    crop = im.crop(box)
    scale = WIDTH[name] / crop.width
    size = (WIDTH[name], round(crop.height * scale))
    crop = crop.resize(size, Image.LANCZOS)
    local = [((x - box[0]) * scale, (y - box[1]) * scale) for x, y in pts]
    photo = printed(crop, rng)
    inner = Image.new("L", size, 0)
    ImageDraw.Draw(inner).polygon(rough(local, rng, wobble=1.2), fill=255)
    # the scissors leave an uneven white margin around the picture
    outer = inner.filter(ImageFilter.MaxFilter(13))
    outer = Image.new("L", size, 0)
    grown = [(x + (x - sum(p[0] for p in local) / len(local)) * 0.0, y) for x, y in local]
    ImageDraw.Draw(outer).polygon(rough(grown, rng, step=14, wobble=5), fill=255)
    outer = ImageChops.lighter(outer, inner.filter(ImageFilter.MaxFilter(11)))
    rgb = Image.composite(photo, Image.new("RGB", size, MARGIN_PAPER), inner)
    rgb.putalpha(outer.filter(ImageFilter.GaussianBlur(0.6)))
    rgb.save(OUT / f"{name}.png", optimize=True)
    return size


def note(name, seed, height=150):
    """Banknote proof cut out with scissors: trimmed scan, slightly uneven rectangle, no margin."""
    rng = random.Random(seed)
    im = Image.open(SRC / f"{name}.jpg").convert("RGB")
    g = im.convert("L").point(lambda v: 255 if v > 70 else 0)
    bbox = g.getbbox()
    l, t, r, b = bbox
    im = im.crop((l + 6, t + 6, r - 6, b - 6))
    w = round(im.width * height / im.height)
    im = im.resize((w, height), Image.LANCZOS)
    # warm the paper a touch so it sits with the buildings
    im = Image.blend(im, Image.new("RGB", im.size, (236, 226, 200)), 0.12)
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).polygon(rough([(2, 2), (w - 2, 2), (w - 2, height - 2), (2, height - 2)], rng, step=12, wobble=1.4), fill=255)
    im.putalpha(mask)
    im.save(OUT / f"{name}.png", optimize=True)
    return im.size


def paper_texture(name="paper", size=(512, 512), base=(242, 235, 220), seed=3):
    """Tileable background paper: soft fibres and blotches."""
    rng = random.Random(seed)
    n = Image.effect_noise(size, 28).filter(ImageFilter.GaussianBlur(0.7))
    blot = Image.effect_noise((size[0] // 16, size[1] // 16), 40).resize(size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(6))
    mix = ImageChops.blend(n, blot, 0.55)
    tex = ImageOps.colorize(mix, tuple(max(0, c - 22) for c in base), tuple(min(255, c + 8) for c in base))
    # mirror into a 2x2 block so the tile repeats without seams
    w, h = size
    full = Image.new("RGB", (w * 2, h * 2))
    full.paste(tex, (0, 0)); full.paste(ImageOps.mirror(tex), (w, 0))
    full.paste(ImageOps.flip(tex), (0, h)); full.paste(ImageOps.flip(ImageOps.mirror(tex)), (w, h))
    full.save(OUT / f"{name}.jpg", quality=88)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for i, n in enumerate(OUTLINES):
        print(n, cutout(n, i + 1))
    for i, n in enumerate(["note20", "note50", "note100"]):
        print(n, note(n, 10 + i))
    paper_texture()
