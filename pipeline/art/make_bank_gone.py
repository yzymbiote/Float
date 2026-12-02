"""Builds site/img/bank-gone.png: the bank's patch of the street with the bank painted out.

Made only from the existing painting (assets/gouache3d.jpg), no new AI art:
- sky: the sky just above the bank, stretched down;
- far city and trees: the skyline at the right edge of the painting, mirrored and repeated;
- ground: the pavement in front of the bank, stretched up into an empty lot.
The result has a soft alpha edge that follows the bank's outline, so the story can fade
the bank out by drawing this patch over it. Run: python pipeline/art/make_bank_gone.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "assets" / "gouache3d.jpg"
OUT = ROOT / "site" / "img" / "bank-gone.png"
X0, Y0, X1, Y1 = 690, 250, 1100, 720          # patch box, in painting pixels
OUTLINE = [(718, 318), (800, 306), (868, 312), (945, 282), (1060, 388), (1048, 402), (1048, 604),
           (1044, 664), (1000, 672), (860, 680), (790, 694), (716, 694)]
HORIZON = 600                                  # where the far trees meet the empty lot


def main() -> None:
    im = Image.open(SRC).convert("RGB")
    w, h = X1 - X0, Y1 - Y0
    plate = Image.new("RGB", (w, h))
    # sky: everything above the bank (right of the tower), stretched a little
    sky = im.crop((725, 0, X1, 285)).resize((w, HORIZON - Y0))
    plate.paste(sky, (0, 0))
    # far city + trees from the right edge, mirrored every other tile so it doesn't read as a repeat
    far = im.crop((1392, 470, 1536, 606))
    fw, fh = far.size
    x, flip = 0, False
    band = Image.new("RGBA", (w, fh), (0, 0, 0, 0))
    while x < w:
        band.paste(ImageOps.mirror(far) if flip else far, (x, 0))
        x += fw
        flip = not flip
    fade = Image.linear_gradient("L").resize((w, fh))            # transparent at the top, solid below
    fade = fade.point(lambda v: min(255, int(v * 2.2)))
    band.putalpha(fade)
    plate.paste(band, (0, HORIZON - fh - Y0 + 10), band)
    # ground: an empty lot in the pavement's own colours, with a faint texture from the pavement
    lot_h = h - (HORIZON - Y0)
    near = im.crop((1100, 642, 1380, 668)).resize((1, 1)).getpixel((0, 0))
    far_c = tuple(min(255, int(c * 1.08)) for c in near)
    lot = Image.linear_gradient("L").resize((w, lot_h))
    lot = Image.composite(Image.new("RGB", (w, lot_h), near), Image.new("RGB", (w, lot_h), far_c), lot)
    texture = im.crop((1100, 642, 1380, 668)).resize((w, lot_h)).filter(ImageFilter.GaussianBlur(2))
    lot = Image.blend(lot, texture, 0.25)
    plate.paste(lot, (0, HORIZON - Y0))
    # soft edge along the horizon
    seam = Image.new("L", (w, h), 0)
    ImageDraw.Draw(seam).rectangle((0, HORIZON - Y0 - 6, w, HORIZON - Y0 + 6), fill=255)
    plate = Image.composite(plate.filter(ImageFilter.GaussianBlur(4)), plate, seam.filter(ImageFilter.GaussianBlur(4)))
    # alpha: the bank's outline, grown a little and feathered
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).polygon([(px - X0, py - Y0) for px, py in OUTLINE], fill=255)
    mask = mask.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(7))
    # hard edge where the glass tower stands in front, so the tower stays crisp
    ImageDraw.Draw(mask).rectangle((0, 0, 722 - X0, h), fill=0)
    # and where the factory's left wall starts (it stands in front of the bank's corner)
    ImageDraw.Draw(mask).polygon([(1037 - X0, 440 - Y0), (w, 440 - Y0), (w, h), (1037 - X0, h)], fill=0)
    plate.putalpha(mask)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    plate.save(OUT, optimize=True)
    print(f"wrote {OUT.relative_to(ROOT)} ({w}x{h}) at {X0},{Y0}")


if __name__ == "__main__":
    main()
