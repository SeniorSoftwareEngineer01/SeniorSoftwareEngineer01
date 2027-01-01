import sys
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1])
dst = Path(__file__).resolve().parent.parent / "assets"
frames = [Image.open(p).convert("RGB") for p in sorted(src.glob("hero-*.png"))]
small = [f.resize((1360, 680), Image.LANCZOS) for f in frames]
small[0].save(dst / "hero.webp", save_all=True, append_images=small[1:], duration=62, loop=0,
              quality=48, method=4, allow_mixed=False, minimize_size=False)
frames[0].save(dst / "hero-still.webp", quality=88, method=6)
Image.open(src / "ground.png").convert("RGB").save(dst / "hero-ground.webp", quality=85, method=6)

# four chapters, two by two
work = Image.new("RGB", (1600, 1200))
for n, p in enumerate(sorted(src.glob("panel-*.png"))):
    im = Image.open(p).convert("RGB")
    im = im.crop((493, 0, 1559, 800) if n == 1 else (267, 0, 1333, 800)).resize((800, 600), Image.LANCZOS)
    cell = Image.new("RGB", (800, 600), im.getpixel((2, 2)))
    cell.paste(im, (0, 80 if n == 3 else 0))
    work.paste(cell, (n % 2 * 800, n // 2 * 600))
work.save(dst / "work.webp", quality=88, method=6)
