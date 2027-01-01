// Language switch, scroll-driven tiles, and the two things a visitor can change: the route and the word.
const { gsap, ScrollTrigger } = window;
const root = document.documentElement, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)');
let tiles = null, paused = false, clock = 0, redraw = () => {};

/* ---------- languages ---------- */
const langButtons = $$('.langs button');
const setLang = (lang, byHand) => {
  // keep the reader on the same chapter when the text changes length
  const here = byHand && $$('.ch').findLast((s) => s.getBoundingClientRect().top <= innerHeight / 2);
  const part = here ? (innerHeight / 2 - here.getBoundingClientRect().top) / here.offsetHeight : 0;
  root.lang = root.dataset.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  langButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === lang)));
  if (!byHand) return;
  try { localStorage.setItem('lang', lang); } catch (e) {}
  ScrollTrigger?.refresh();
  if (here) scrollTo({ top: here.offsetTop + part * here.offsetHeight - innerHeight / 2, behavior: 'instant' });
  if (tiles) still.matches ? (tiles.state.dir = side(), redraw()) : gsap.to(tiles.state, { dir: side(), duration: 0.9, ease: 'power3.inOut', overwrite: 'auto' });
};
const side = () => (root.dir === 'rtl' ? -1 : 1);
langButtons.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.set, true)));
setLang(root.dataset.lang, false);

/* ---------- the header wears the colours of the chapter under it ---------- */
const bar = $('.bar'), chapters = $$('.ch');
const dress = () => {
  const under = chapters.findLast((s) => s.getBoundingClientRect().top <= 34) || chapters[0];
  if (bar.dataset.on === under.id) return;
  bar.dataset.on = under.id;
  const c = getComputedStyle(under);
  for (const el of [bar, $('#pause')]) for (const v of ['--g', '--i']) el.style.setProperty(v, c.getPropertyValue(v));
};
addEventListener('scroll', dress, { passive: true });
dress();

/* ---------- the route ---------- */
const km = $('#km'), planButtons = $$('[data-plan]'), count = { v: 81 };
const setPlan = (plan) => {
  planButtons.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.plan === plan)));
  const to = plan ? 81 : 151;
  if (!gsap || still.matches || paused) {
    count.v = to; km.textContent = to;
    if (tiles) { tiles.state.plan = plan; redraw(); }
    return;
  }
  gsap.to(count, { v: to, duration: 1.3, ease: 'power3.inOut', overwrite: true, onUpdate: () => { km.textContent = Math.round(count.v); } });
  if (tiles) gsap.to(tiles.state, { plan, duration: 1.5, ease: 'power2.inOut', overwrite: 'auto' });
};
planButtons.forEach((b) => b.addEventListener('click', () => setPlan(+b.dataset.plan)));

/* ---------- the tiles ---------- */
const boot = async () => {
  const { createTiles } = await import('./tiles.js');
  await Promise.all([document.fonts.load('800 100px Kufam', 'دارجة'), document.fonts.load('800 100px Kufam', 'Salam')]);
  tiles = createTiles($('#tiles'));
  const { state } = tiles;
  document.body.classList.add('live');
  state.dir = side();
  gsap.registerPlugin(ScrollTrigger);

  // phones start lighter; any machine that struggles drops a step
  let ratio = Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2);
  const fit = () => tiles.resize(root.clientWidth, $('#tiles').clientHeight, ratio);
  fit();

  // the position along the formations is the sum of every chapter's arrival
  const arrivals = chapters.slice(1).map((trigger) => ScrollTrigger.create({ trigger, start: 'top bottom', end: 'top 12%' }));
  const walk = ScrollTrigger.create({ trigger: chapters[0], start: 'top top', end: 'bottom 62%' });
  const aim = { s: 0, through: 0 };
  const read = () => {
    aim.s = arrivals.reduce((sum, a) => sum + a.progress, 0);
    aim.through = walk.progress;
  };

  let last = performance.now(), slow = 0;
  const draw = () => {
    read();
    const quiet = still.matches;
    if (quiet) { state.s = Math.round(aim.s); state.through = 0; } else {
      const k = 1 - Math.exp(-gsap.ticker.deltaRatio(60) * 0.13);
      state.s += (aim.s - state.s) * k;
      if (Math.abs(aim.s - state.s) > 1.5) state.s = aim.s - Math.sign(aim.s - state.s) * 1.5;   // jumps do not replay every chapter
      if (Math.abs(aim.s - state.s) < 0.0005) state.s = aim.s;
      state.through += (aim.through - state.through) * k;
    }
    tiles.render(clock, quiet);
  };
  const tick = () => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused) clock += dt;
    draw();
    slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); slow = 0; fit(); }
  };
  redraw = draw;
  const run = () => { gsap.ticker.remove(tick); removeEventListener('scroll', draw); if (still.matches) { addEventListener('scroll', draw, { passive: true }); draw(); } else gsap.ticker.add(tick); };
  still.addEventListener('change', run);
  addEventListener('resize', () => { fit(); ScrollTrigger.refresh(); if (still.matches) draw(); });
  ScrollTrigger.refresh();

  // opening: the gate builds itself from the ground up, once
  if (!still.matches && scrollY < innerHeight * 0.5) { state.intro = 0; gsap.to(state, { intro: 1, duration: 2.6, ease: 'power2.out' }); }
  // first visit to the map: show the long day, then the planned one
  if (!still.matches) ScrollTrigger.create({ trigger: '#routes', start: 'top 60%', once: true, onEnter: () => {
    state.plan = 0; count.v = 151; km.textContent = 151; gsap.delayedCall(1.3, setPlan, [1]);
  } });
  run();

  const at = (e) => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2];
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') tiles.point(...at(e)); }, { passive: true });
  root.addEventListener('pointerleave', () => tiles.leave());
  addEventListener('click', (e) => { if (!still.matches && !paused && !e.target.closest('a,button,input,label')) tiles.ripple(...at(e), clock); });

  // the word
  const input = $('#word');
  let wait, shown = input.value;
  const write = () => {
    const text = input.value.trim();
    if (!text || text === shown) return;
    shown = text;
    tiles.write(text);
    if (still.matches || paused) { state.morph = 1; redraw(); } else gsap.fromTo(state, { morph: 0 }, { morph: 1, duration: 1.3, ease: 'power2.inOut', overwrite: 'auto' });
  };
  input.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(write, 320); });
  $('#write').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(wait); write(); });
  $$('[data-word]').forEach((b) => b.addEventListener('click', () => { input.value = b.dataset.word; write(); }));

  $('#pause').addEventListener('click', (e) => { paused = !paused; e.currentTarget.setAttribute('aria-pressed', String(paused)); });
};

if (gsap) boot().catch((error) => { console.error(error); tiles = null; document.body.classList.remove('live'); document.body.classList.add('flat'); });
else document.body.classList.add('flat');
