"""Compose the 56 generic Minor Arcana into the Fate's Hand frame.
Art: Rider-Waite-Smith 1909 (Pamela Colman Smith), public domain.
Usage: python3 -I compose_minors.py FRAME BACK RAWDIR FONT OUTDIR"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps, ImageChops

frame_p, back_p, raw_d, font_p, out_d = sys.argv[1:6]
out = Path(out_d); out.mkdir(parents=True, exist_ok=True)
W, H = 480, 822  # same export as the published Major Arcana

frame = Image.open(frame_p).convert("RGB")
FW, FH = frame.size
# Checkerboard (pseudo-transparency) = bright, unsaturated pixels.
hsv = frame.convert("HSV")
h, s, v = hsv.split()
checker = Image.eval(ImageChops.darker(Image.eval(s, lambda x: 255 if x < 30 else 0), Image.eval(v, lambda x: 255 if x > 215 else 0)), lambda x: x)
# Flood from the centre (window) and from the four corners (outside the rounded edge).
def flood(seed):
    m = checker.copy()
    ImageDraw.floodfill(m, seed, 128, thresh=0)
    return Image.eval(m, lambda x: 255 if x == 128 else 0)
window = flood((FW // 2, FH // 2))
outside = ImageChops.lighter(ImageChops.lighter(flood((2, 2)), flood((FW - 3, 2))), ImageChops.lighter(flood((2, FH - 3)), flood((FW - 3, FH - 3))))
# Grow both holes by a few px to swallow the anti-aliased white fringe.
window = window.filter(ImageFilter.MaxFilter(7))
outside = outside.filter(ImageFilter.MaxFilter(7))
bbox = window.getbbox()
print("window bbox", bbox, "frame", frame.size)
frame_alpha = ImageOps.invert(ImageChops.lighter(window, outside))
frame_rgba = frame.copy(); frame_rgba.putalpha(frame_alpha)

SUITS = [("Wands", "Wands"), ("Cups", "Cups"), ("Swords", "Swords"), ("Pents", "Pentacles")]
RANKS = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"]
ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"]
GOLD = (233, 205, 132)

def tracked(draw, text, font, cy, tracking):
    widths = [draw.textlength(c, font=font) for c in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x = (FW - total) / 2
    for c, w in zip(text, widths):
        draw.text((x, cy), c, font=font, fill=GOLD, anchor="lm")
        x += w + tracking

def fit(draw, text, maxsize, maxw, tracking):
    for size in range(maxsize, 10, -1):
        f = ImageFont.truetype(font_p, size)
        if sum(draw.textlength(c, font=f) for c in text) + tracking * (len(text) - 1) <= maxw:
            return f

# Banner centres measured on the frame (top cartouche / bottom band).
TOP_CY, BOT_CY = 0.042 * FH, 0.952 * FH
deck = []
for code, suit in SUITS:
    for i, rank in enumerate(RANKS):
        raw = Image.open(Path(raw_d) / f"{code}{i+1:02d}.jpg").convert("RGB")
        rw, rh = raw.size
        named = i == 0 or i >= 10  # RWS prints a title band on Aces and courts
        crop = (int(rw * .055), int(rh * .045), int(rw * .945), int(rh * (.855 if i == 0 else .885 if named else .955)))
        art = ImageOps.fit(raw.crop(crop), (bbox[2] - bbox[0], bbox[3] - bbox[1]), Image.Resampling.LANCZOS, centering=(.5, .35))
        canvas = Image.new("RGB", (FW, FH), (9, 12, 40))
        canvas.paste(art, bbox[:2])
        canvas.paste(frame_rgba, (0, 0), frame_rgba)
        d = ImageDraw.Draw(canvas)
        tracked(d, ROMAN[i], ImageFont.truetype(font_p, 52), TOP_CY, 3)
        title = f"{rank} of {suit}".upper()
        tracked(d, title, fit(d, title, 52, FW * 0.47, 2), BOT_CY, 2)
        slug = f"{suit.lower()}-{i+1:02d}"
        canvas.resize((W, H), Image.Resampling.LANCZOS).save(out / f"{slug}.jpg", quality=84, optimize=True, progressive=True)
        deck.append(slug)
back = Image.open(back_p).convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
back.save(out.parent / "back.jpg", quality=84, optimize=True, progressive=True)
print(len(deck), "minors written")
