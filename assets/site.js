// Language switch, 3D card tilt, and the three WebGL scenes: hero wall, zellige network, rosette.
{
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const nightQuery = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : nightQuery.matches;
  const rtl = () => root.dir === 'rtl';
  const now = () => performance.now() / 1000;
  const ratio = () => Math.min(devicePixelRatio, 2);

  // languages: English by default, French and Arabic on request
  const buttons = [...document.querySelectorAll('.langs button')];
  const setLang = (lang, save) => {
    root.lang = root.dataset.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === lang)));
    if (save) try { localStorage.setItem('lang', lang); } catch (e) {}
  };
  buttons.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.set, true)));
  setLang(root.dataset.lang, false);

  // cards lean toward the pointer
  for (const card of document.querySelectorAll('.tilt')) {
    card.addEventListener('pointermove', (e) => {
      if (!fine.matches || still.matches) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.classList.add('live');
      card.style.setProperty('--ry', `${(x - 0.5) * 14}deg`);
      card.style.setProperty('--rx', `${(0.5 - y) * 12}deg`);
      card.style.setProperty('--gx', `${x * 100}%`);
      card.style.setProperty('--gy', `${y * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('live');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  }

  // each scene draws only while it is on screen
  const scenes = [];
  const loop = () => {
    const t = now();
    let any = false;
    for (const s of scenes) if (s.visible) { s.draw(t, still.matches); any = true; }
    if (any && !still.matches) requestAnimationFrame(loop); else running = false;
  };
  let running = false;
  const kick = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
  const watch = (el, draw) => {
    const s = { visible: false, draw };
    scenes.push(s);
    new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; if (s.visible) kick(); }, { rootMargin: '80px' }).observe(el);
    return s;
  };
  const norm = (e, el, mirror = false) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 2 - 1;
    return [mirror ? -x : x, 1 - (e.clientY - r.top) / r.height * 2];
  };

  const boot = async () => {
    const [{ createWall }, { createNetwork }, { createRosette }] = await Promise.all([
      import('./zellige.js'), import('./network.js'), import('./rosette.js')]);

    // hero wall: hover lifts tiles, a click sends a wave, scrolling tips the camera
    const hero = document.querySelector('.hero');
    const wall = createWall(document.getElementById('wall'));
    const fitWall = () => wall.resize(hero.clientWidth, hero.clientHeight, ratio());
    fitWall();
    hero.addEventListener('pointermove', (e) => wall.point(...norm(e, hero, rtl())));
    hero.addEventListener('pointerleave', () => wall.leave());
    hero.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') wall.leave(); });
    hero.addEventListener('pointerdown', (e) => { if (!still.matches) wall.ripple(...norm(e, hero, rtl()), now()); });
    addEventListener('scroll', () => wall.scroll(scrollY / hero.clientHeight), { passive: true });
    watch(hero, (t, s) => wall.render(s ? 0 : t, s));

    // zellige network: drag to turn, click or the button to run a pass
    const netCanvas = document.getElementById('net');
    const net = createNetwork(netCanvas);
    const fitNet = () => net.resize(netCanvas.clientWidth, netCanvas.clientHeight, ratio());
    fitNet();
    const items = [...document.querySelectorAll('#layers li')];
    let shown = -2;
    netCanvas.addEventListener('pointerdown', (e) => { netCanvas.setPointerCapture(e.pointerId); net.down(e.clientX, e.clientY); });
    netCanvas.addEventListener('pointermove', (e) => net.move(e.clientX, e.clientY, ...norm(e, netCanvas)));
    netCanvas.addEventListener('pointerup', () => { net.up(now()); kick(); });
    netCanvas.addEventListener('pointerleave', () => net.leave());
    document.getElementById('run').addEventListener('click', () => { net.pass(now()); kick(); });
    items.forEach((li) => li.addEventListener('pointerenter', () => { li.classList.add('on'); }));
    items.forEach((li) => li.addEventListener('pointerleave', () => { li.classList.remove('on'); }));
    watch(netCanvas, (t, s) => {
      const l = net.render(s ? 0 : t, s);
      if (l !== shown) { shown = l; items.forEach((li) => li.classList.toggle('on', +li.dataset.l === l)); }
    });

    // rosette: drag to spin, click to scatter
    const rosetteCanvas = document.getElementById('rosette');
    const rosette = createRosette(rosetteCanvas);
    const fitRosette = () => rosette.resize(rosetteCanvas.clientWidth, ratio());
    fitRosette();
    const contact = rosetteCanvas.closest('section');
    contact.addEventListener('pointermove', (e) => { rosette.point(...norm(e, rosetteCanvas)); rosette.move(e.clientX); });
    contact.addEventListener('pointerleave', () => rosette.leave());
    rosetteCanvas.addEventListener('pointerdown', (e) => { rosetteCanvas.setPointerCapture(e.pointerId); rosette.down(e.clientX); });
    rosetteCanvas.addEventListener('pointerup', () => { rosette.up(now()); kick(); });
    watch(rosetteCanvas, (t, s) => rosette.render(s ? 0 : t, s));

    const paintTheme = () => { wall.theme(isDark()); net.theme(isDark()); };
    paintTheme();
    const redraw = () => { fitWall(); fitNet(); fitRosette(); if (still.matches) for (const s of scenes) s.draw(0, true); else kick(); };
    addEventListener('resize', redraw);
    nightQuery.addEventListener('change', () => { paintTheme(); redraw(); });
    new MutationObserver(() => { paintTheme(); redraw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    still.addEventListener('change', redraw);
    kick();
  };

  boot().catch((error) => {
    console.error(error);
    document.body.classList.add('flat');
  });
}
