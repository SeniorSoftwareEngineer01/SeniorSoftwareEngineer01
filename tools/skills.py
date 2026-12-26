# Skills panel for the README: glazed eight-point zellige tiles, drawn flat with Pillow.
import math, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import os
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts') + os.sep  # TTF copies of assets/vendor fonts, see tools/README.md
OUT = sys.argv[1]
K = 2                                   # supersampling
W, H = 1600 * K, 900 * K
BG = (242, 238, 232)
CLAY, KRAFT, SLATE = (201, 104, 70), (211, 162, 124), (64, 62, 58)
IVORY = (250, 246, 234)
tiles = [
    ('FT', 'Fine-tuning', CLAY), ('Q4', 'Quantization', KRAFT), ('RAG', 'Arabic RAG', CLAY), ('ASR', 'Speech & OCR', SLATE),
    ('Rs', 'Rust', KRAFT), ('Py', 'Python', SLATE), ('Go', 'Go', CLAY), ('GIS', 'GIS & routing', KRAFT),
]

def font(path, size, weight):
    f = ImageFont.truetype(F + path, size); f.set_variation_by_axes([weight]); return f

def star(cx, cy, r):
    pts = []
    inner = r * math.cos(math.pi / 4) / math.cos(math.pi / 8)
    for k in range(16):
        rr = r if k % 2 == 0 else inner
        a = k * math.pi / 8 + math.pi / 8
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts

def shade(c, f): return tuple(max(0, min(255, int(v * f))) for v in c)

img = Image.new('RGB', (W, H), BG)
# soft shadows first
sh = Image.new('L', (W, H), 0)
ds = ImageDraw.Draw(sh)
cells = []
for i, t in enumerate(tiles):
    col, row = i % 4, i // 4
    cx, cy = (200 + col * 400) * K, (205 + row * 435) * K
    cells.append((cx, cy, t))
    ds.polygon(star(cx + 34 * K, cy + 40 * K, 160 * K), fill=120)
sh = sh.filter(ImageFilter.GaussianBlur(18 * K))
img.paste((150, 140, 130), (0, 0), sh)

d = ImageDraw.Draw(img)
mono = font('source-serif-latin.ttf', 96 * K, 600)
label = font('source-serif-latin.ttf', 52 * K, 600)
for cx, cy, (sym, name, c) in cells:
    r = 160 * K
    for k in range(18 * K, 0, -1):              # extruded side
        d.polygon(star(cx + k * 0.55, cy + k, r), fill=shade(c, 0.72 if c != SLATE else 0.65))
    d.polygon(star(cx, cy, r), fill=c)            # glazed face
    # bevel: lighter rim on the upper left, darker on the lower right
    face = Image.new('L', (W, H), 0); ImageDraw.Draw(face).polygon(star(cx, cy, r), fill=255)
    inner = Image.new('L', (W, H), 0); ImageDraw.Draw(inner).polygon(star(cx + 3 * K, cy + 4 * K, r - 14 * K), fill=255)
    rim = ImageChops.subtract(face, inner)
    img.paste(shade(c, 1.22), (0, 0), rim)
    gloss = Image.new('L', (W, H), 0)
    ImageDraw.Draw(gloss).ellipse((cx - r * 0.9, cy - r * 1.05, cx + r * 0.35, cy - r * 0.15), fill=46)
    gloss = ImageChops.multiply(gloss.filter(ImageFilter.GaussianBlur(26 * K)), inner)
    img.paste((255, 255, 255), (0, 0), gloss)
    d = ImageDraw.Draw(img)
    d.text((cx, cy + 6 * K), sym, font=mono, fill=IVORY, anchor='mm')
    d.text((cx, cy + 228 * K), name, font=label, fill=(31, 30, 28), anchor='mm')

img.resize((1600, 900), Image.LANCZOS).save(OUT, quality=90, method=6)
