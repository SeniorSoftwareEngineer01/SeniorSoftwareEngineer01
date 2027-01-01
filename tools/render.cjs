// Re-renders the README images from the live scene (banner.html). Needs Playwright, and Python 3 with Pillow.
//   node tools/render.cjs <frames-dir>  &&  python3 tools/encode.py <frames-dir>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.resolve(process.argv[2] || 'frames');
const FPS = 16, LOOP = 9, WORKERS = 3;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((req, res) => {
    const file = path.join(root, path.normalize(new URL(req.url, 'http://x').pathname));
    fs.readFile(file, (err, data) => {
      res.writeHead(err ? 404 : 200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (address, ready, height) => {
    const page = await browser.newPage({ viewport: { width: 1600, height } });
    page.on('pageerror', (e) => { throw e; });
    await page.goto(url + address);
    await page.waitForFunction(ready);
    await page.evaluate(() => document.fonts.ready);
    return page;
  };

  // Frames are independent, so a few pages share them.
  const pages = await Promise.all(Array.from({ length: WORKERS }, () => open('/banner.html', 'window.frame', 800)));
  await Promise.all(pages.map(async (page, w) => {
    for (let i = w; i < FPS * LOOP; i += WORKERS) {
      await page.evaluate((t) => window.frame(t), i / FPS);
      await page.screenshot({ path: path.join(out, `hero-${String(i).padStart(3, '0')}.png`) });
    }
  }));
  const [page] = pages;
  await page.evaluate(() => { document.body.classList.add('plain'); window.frame(0); });
  await page.screenshot({ path: path.join(out, 'ground.png') });
  for (const [n, s, ground, t] of [['a', 1, '#211b26', 2.75], ['b', 4, '#0b4f3f', 1], ['c', 2, '#1a3c9a', 2], ['d', 5, '#a8401f', 0]]) {
    await page.evaluate(([s, g, t]) => window.panel(s, g, t), [s, ground, t]);
    await page.screenshot({ path: path.join(out, `panel-${n}.png`) });
  }

  await browser.close();
  server.close();
})();
