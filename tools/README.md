# How the images are made

The README images come from the same Three.js tiles as the portfolio (`assets/tiles.js`), staged by `banner.html`:

- `assets/hero.webp`, `hero-still.webp`: the banner.
- `assets/hero-ground.webp`: the gate without text, shown when a browser has no WebGL.
- `assets/work.webp`: four chapters side by side.

```sh
npm i playwright && npx playwright install chromium
pip install pillow
node tools/render.cjs frames && python3 tools/encode.py frames
```

Fonts are Kufam and Readex Pro (SIL Open Font License). Scroll and counters use GSAP, under its [standard licence](https://gsap.com/standard-license).
