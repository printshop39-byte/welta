import * as THREE from '../assets/vendor/three.module.js';
import { gsap } from '../assets/vendor/gsap/index.js';
import { ScrollTrigger } from '../assets/vendor/gsap/ScrollTrigger.js';
import Lenis from '../assets/vendor/lenis.js';
import { buildWorld } from './world.js';
import { buildFilm, layoutFor, FOV } from './film.js';
import { CHAPTERS } from './content.js';
import { hold } from './ui.js';

const $ = s => document.querySelector(s), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const query = new URLSearchParams(location.search);

const flat = why => { console.info('Showing the page without the film:', why); root.className = 'flat'; };

async function start() {
  const canvas = $('#stage'), bar = $('#progress i'); let renderer;
  if (query.has('flat')) return flat('asked for');
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return flat('no WebGL'); }
  const small = Math.min(innerWidth, innerHeight) < 820 && matchMedia('(pointer:coarse)').matches || innerWidth < 700;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; // brand colours and the photograph stay exact

  let world;
  try { world = await buildWorld(renderer, p => { $('#bar').style.transform = `scaleX(${p})`; $('#loadtext').textContent = `Loading ${Math.round(p * 100)}%`; }, small); }
  catch (e) { console.warn(e); return flat('a file did not load'); }

  const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 160), track = $('#track');
  const caps = Object.fromEntries([...document.querySelectorAll('[data-cap]')].map(e => [e.dataset.cap, e]));
  const mark = $('header .mark'); let markX = 0, markW = 0;
  let film, layout, W, H, scale = 1, cap = small ? 1.5 : 2;

  /* ---------- size ---------- */
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const again = !film || Math.abs(w / h - layout.aspect) > .02 && (w !== W || Math.abs(h - H) > 130); // a phone's address bar must not rebuild the film
    W = w; H = h; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap) * scale); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    if (again) { if (film) { film.tl.kill(); gsap.set(Object.values(caps), { clearProps: 'all' }); } layout = layoutFor(W / H); film = buildFilm(layout, caps); root.style.setProperty('--screens', film.length); ScrollTrigger.refresh(); }
    { const b = mark.getBoundingClientRect(); markX = b.left; markW = b.width; }
    measureTrack(); dirty = true;
  }

  /* ---------- scroll is the film's clock ---------- */
  let width = innerWidth, turned = false, place = 0, resized = false; // resizing empties the canvas, so it waits for the next frame, just before drawing
  let dirty = true, goal = 0, now = 0, top = 0, span = 1; gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true }); // a phone's address bar sliding away is not a resize
  const measureTrack = () => { top = track.offsetTop; span = track.offsetHeight; }; // read once per resize, never per frame
  const st = ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom', onUpdate: s => { goal = s.progress; }, onRefresh: s => { goal = s.progress; } });
  resize(); measureTrack(); st.refresh(); goal = now = st.progress;
  const lenis = calm.matches ? null : new Lenis({ lerp: .11, wheelMultiplier: 1, touchMultiplier: 1.2, syncTouch: false, autoRaf: false });
  lenis?.on('scroll', ScrollTrigger.update);
  addEventListener('welta:hold', e => e.detail ? lenis?.stop() : lenis?.start());
  addEventListener('resize', () => { turned = innerWidth !== width; if (turned) resized = true; });
  new ResizeObserver(() => { resized = true; }).observe(canvas);

  /* ---------- chapters ---------- */
  const menu = $('#menu'), nav = $('#chapters'), word = menu.querySelector('span'), main = $('main');
  const open = o => { if (o === root.classList.contains('menu-open')) return; root.classList.toggle('menu-open', o); nav.inert = !o; main.inert = o; menu.setAttribute('aria-expanded', o); word.textContent = o ? 'Close' : 'Chapters'; hold('menu', o); };
  const yOf = k => top + film.marks[k] / film.length * (span - innerHeight);
  const jump = k => { open(false); const y = k === 'founder' ? 0 : yOf(k); lenis ? lenis.scrollTo(y, { duration: 2.2 }) : scrollTo(0, y); };
  nav.firstElementChild.append(...CHAPTERS.map(([k, name]) => { const li = document.createElement('li'), a = document.createElement('a'); a.href = '#c-' + ({ p1: 'process', w0: 'workshop', y0: 'journey', m0: 'map' }[k] || k); a.textContent = name; a.dataset.go = k; li.append(a); return li; }));
  document.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); jump(a.dataset.go); } else if (!e.target.closest('#chapters,#menu')) open(false); });
  menu.addEventListener('click', () => open(!root.classList.contains('menu-open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { open(false); menu.focus(); } });
  $('.skip').addEventListener('click', e => { e.preventDefault(); const a = $('#after'); lenis ? lenis.scrollTo(a, { immediate: true, force: true }) : a.scrollIntoView(); a.focus({ preventScroll: true }); });

  /* ---------- the camera leans a little towards the cursor (computers only) ---------- */
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; lean.tx = e.clientX / W * 2 - 1; lean.ty = e.clientY / H * 2 - 1; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { lean.tx = lean.ty = 0; });
  }

  /* ---------- one frame ---------- */
  function draw(sec) {
    const t = now * film.length; film.tl.time(t, true); const c = film.cam;
    const yaw = c.yaw + lean.x * .025, pitch = c.pitch - lean.y * .025, cp = Math.cos(pitch); camera.position.set(c.x + c.d * Math.sin(yaw) * cp, c.y + c.d * Math.sin(pitch), c.z + c.d * Math.cos(yaw) * cp); camera.lookAt(c.x, c.y, c.z);
    camera.setViewOffset(W, H, -c.ox * W, -c.oy * H, W, H);
    world.update(film.v, c, t, layout, sec, renderer.domElement.height / (2 * Math.tan(FOV * Math.PI / 360)));
    renderer.render(world.scene, camera);
    let over = 0; if (world.set.map.visible) for (let i = 0; i < 4; i++) over += world.overMap(camera, (2 * markX + markW * (.05 + i * .6)) / W - 1, 1 - 76 / H); // how much of the wordmark lies on the map
    root.classList.toggle('on-dark', film.dark(t) || over === 4); root.classList.toggle('half-dark', over > 0 && over < 4);
    let cur = CHAPTERS[0][0]; for (const [k] of CHAPTERS) if (t >= film.marks[k] - .6) cur = k;
    if (draw.cur !== cur) { draw.cur = cur; nav.querySelectorAll('a').forEach(a => a.dataset.go === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  }

  /* ---------- performance: watch real frame times and trade sharpness for smoothness ---------- */
  const panel = query.has('perf') && $('#perf'); if (panel) panel.hidden = false;
  let last = 0, acc = 0, n = 0, slow = 0, fast = 0;
  function measure(dt) {
    if (dt > 250) return; acc += dt; if (++n < 45) return; const ms = acc / n; acc = n = 0;
    if (ms > 24) { fast = 0; if (++slow > 1 && scale > .5) { scale = Math.max(.5, scale - .15); slow = 0; resized = true; } } else if (ms < 14) { slow = 0; if (++fast > 8 && scale < 1) { scale = Math.min(1, scale + .1); fast = 0; resized = true; } }
    window.dispatchEvent(new CustomEvent('welta:perf', { detail: { fps: Math.round(1000 / ms), scale } }));
    if (panel) panel.textContent = `${Math.round(1000 / ms)} fps\nsharpness ${Math.round(scale * 100)}%\n${renderer.info.render.calls} draws\n${Math.round(renderer.info.render.triangles / 1000)}k triangles`;
  }
  function frame(ms) {
    if (!turned) place = goal;
    if (resized) { resized = false; resize(); if (turned) { turned = false; width = innerWidth; ScrollTrigger.refresh(); if (place > 0 && place < 1) weltaFilm.at(place * film.length); } } // turning a phone keeps your place
    const dt = Math.min(100, ms - last || 16); lenis?.raf(ms); if (calm.matches) ScrollTrigger.update();
    const d = goal - now; now = calm.matches || Math.abs(d) < 1e-5 ? goal : now + d * (1 - Math.exp(-dt / 30));
    if (!calm.matches) { const k = 1 - Math.exp(-dt / 220); lean.x += (Math.max(-1, Math.min(1, lean.tx)) - lean.x) * k; lean.y += (Math.max(-1, Math.min(1, lean.ty)) - lean.y) * k; } else lean.x = lean.y = 0;
    const left = top + span - scrollY, edge = left < 70, past = left < 0; // how much of the film is still below the top of the window
    if (edge !== frame.edge) root.classList.toggle('past', frame.edge = edge);
    if (goal !== frame.bar) bar.style.transform = `scaleX(${frame.bar = goal})`;
    if (goal > .03 && !frame.gone) { frame.gone = true; root.classList.add('explored'); }
    if (!past && !document.hidden && (!calm.matches || d || dirty)) { draw(calm.matches ? 0 : ms / 1000); dirty = false; measure(ms - last); } else { acc = n = 0; }
    last = ms;
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); renderer.setAnimationLoop(null); flat('graphics were reset'); });

  now = goal; renderer.compile(world.scene, camera); draw(0);
  renderer.setAnimationLoop(frame);
  root.classList.remove('loading');
  // for testing: weltaFilm.at(screens) jumps the film
  window.weltaFilm = { get marks() { return film.marks; }, get length() { return film.length; }, get time() { return now * film.length; }, info: renderer.info, cam: () => ({ ...film.cam }), at(t) { const y = top + t / film.length * (span - innerHeight); lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); ScrollTrigger.update(); now = goal = t / film.length; } };
}
start().catch(e => { console.warn(e); flat('an error'); });
