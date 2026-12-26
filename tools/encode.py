import sys
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1])
dst = Path(__file__).resolve().parent.parent / "assets"
frames = [Image.open(p).convert("RGB") for p in sorted(src.glob("hero-*.png"))]
small = [f.resize((1360, 680), Image.LANCZOS) for f in frames]
small[0].save(dst / "hero.webp", save_all=True, append_images=small[1:], duration=50, loop=0,
              quality=48, method=4, allow_mixed=False, minimize_size=False)
frames[0].save(dst / "hero-still.webp", quality=88, method=6)
Image.open(src / "ground.png").convert("RGB").save(dst / "hero-ground.webp", quality=85, method=6)
Image.open(src / "skills.png").convert("RGB").save(dst / "skills.webp", quality=90, method=6)
