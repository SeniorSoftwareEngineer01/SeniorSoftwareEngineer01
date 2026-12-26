// Language switch, the hero's zellige wall and the contact rosette.
{
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const nightQuery = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : nightQuery.matches;
  const rtl = () => root.dir === 'rtl';
  const now = () => performance.now() / 1000;

  document.getElementById('lang').addEventListener('click', () => {
    const lang = root.dataset.lang === 'ar' ? 'en' : 'ar';
    root.lang = root.dataset.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try { localStorage.setItem('lang', lang); } catch (e) {}
  });

  // Draw only while a canvas is on screen.
  const onScreen = (el, start) => {
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); }, { rootMargin: '100px' });
    seen.observe(el);
    return () => el.getBoundingClientRect().bottom > 0 && el.getBoundingClientRect().top < innerHeight;
  };

  const boot = async () => {
    const { createWall } = await import('./zellige.js');
    const { createRosette } = await import('./rosette.js');
    const hero = document.querySelector('.hero');
    const wall = createWall(document.getElementById('wall'));
    const fitWall = () => wall.resize(hero.clientWidth, hero.clientHeight, Math.min(devicePixelRatio, 2));
    const paintTheme = () => wall.theme(isDark());
    fitWall();
    paintTheme();

    // The canvas is mirrored in Arabic, so the pointer is mirrored too.
    const at = (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * 2 - 1;
      return [rtl() ? -x : x, 1 - (e.clientY - r.top) / r.height * 2];
    };
    hero.addEventListener('pointermove', (e) => wall.point(...at(e)));
    hero.addEventListener('pointerleave', () => wall.leave());
    hero.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') wall.leave(); });
    hero.addEventListener('pointerdown', (e) => { if (!still.matches) wall.ripple(...at(e), now()); });

    let heroRunning = false;
    const heroVisible = onScreen(hero, () => { if (!heroRunning) { heroRunning = true; requestAnimationFrame(heroLoop); } });
    function heroLoop() {
      if (still.matches) { wall.render(0, true); heroRunning = false; return; }
      wall.render(now());
      if (heroVisible()) requestAnimationFrame(heroLoop); else heroRunning = false;
    }

    const rosetteCanvas = document.getElementById('rosette');
    const rosette = createRosette(rosetteCanvas);
    const fitRosette = () => rosette.resize(rosetteCanvas.clientWidth, Math.min(devicePixelRatio, 2));
    fitRosette();
    rosetteCanvas.closest('section').addEventListener('pointermove', (e) => {
      const r = rosetteCanvas.getBoundingClientRect();
      rosette.point((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    });
    rosetteCanvas.closest('section').addEventListener('pointerleave', () => rosette.leave());
    let rosetteRunning = false;
    const rosetteVisible = onScreen(rosetteCanvas, () => { if (!rosetteRunning) { rosetteRunning = true; requestAnimationFrame(rosetteLoop); } });
    function rosetteLoop() {
      rosette.render(still.matches ? 0 : now());
      if (!still.matches && rosetteVisible()) requestAnimationFrame(rosetteLoop); else rosetteRunning = false;
    }

    const redraw = () => {
      fitWall(); fitRosette();
      if (still.matches) { wall.render(0, true); rosette.render(0); }
    };
    addEventListener('resize', redraw);
    nightQuery.addEventListener('change', () => { paintTheme(); redraw(); });
    new MutationObserver(() => { paintTheme(); redraw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    still.addEventListener('change', () => {
      if (!still.matches) { heroRunning = rosetteRunning = true; requestAnimationFrame(heroLoop); requestAnimationFrame(rosetteLoop); }
      else redraw();
    });
  };

  boot().catch((error) => {
    console.error(error);
    document.body.classList.add('flat');
  });
}
