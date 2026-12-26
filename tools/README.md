# How the images are made

- **Banner** (`assets/hero.webp`, `hero-still.webp`, `hero-ground.webp`): rendered from the same Three.js scene as the portfolio. `banner.html#banner` sets the title over the wall.

  ```sh
  npm i playwright && npx playwright install chromium
  node tools/render.cjs frames && python3 tools/encode.py frames
  ```

- **Skills panel** (`assets/skills.webp`): eight glazed zellige tiles drawn with Pillow. It needs TTF copies of the two web fonts in `tools/fonts/`:

  ```sh
  pip install pillow fonttools brotli
  python3 -c "from fontTools.ttLib import TTFont as T
  for n in ['source-serif-latin','markazi-arabic']:
      f=T('assets/vendor/'+n+'.woff2'); f.flavor=None; f.save('tools/fonts/'+n+'.ttf')"
  python3 tools/skills.py assets/skills.webp
  ```
