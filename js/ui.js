// The parts of the page that do not need 3D: they keep working even when the film cannot run.
import { CERTIFICATES } from './content.js';

const $ = s => document.querySelector(s), root = document.documentElement;

/* ---------- plain-text list of records, and the scalloped edge below the film ---------- */
$('#certlist').append(...CERTIFICATES.map(c => { const li = document.createElement('li'); li.textContent = c.date ? `${c.title}, ${c.date}` : c.title; return li; }));
{ let d = 'M0 60'; for (let i = 0; i < 24; i++) d += `Q${i * 50 + 25} -22 ${(i + 1) * 50} 60`; $('#hem').setAttribute('d', d + 'Z'); $('#hemstitch').setAttribute('d', d); }

/* ---------- hold the page still while the menu or a picture is open ---------- */
const holders = new Set();
export function hold(who, on) {
  const before = holders.size > 0; on ? holders.add(who) : holders.delete(who);
  const now = holders.size > 0; if (now === before) return;
  if (now) root.style.setProperty('--bar', innerWidth - root.clientWidth + 'px'); // the scrollbar's own width, so nothing jumps
  root.classList.toggle('held', now); dispatchEvent(new CustomEvent('welta:hold', { detail: now }));
}

/* ---------- pictures and certificates, larger ---------- */
const box = $('#lightbox'), pic = box.querySelector('img'), view = box.querySelector('.view'), note = box.querySelector('p');
let s = 1, x = 0, y = 0, from, touches = new Map(), gap = 0, moved = 0, tapped = 0, onPic = false;
const place = () => { const mx = Math.max(0, (pic.offsetWidth * s - view.clientWidth) / 2), my = Math.max(0, (pic.offsetHeight * s - view.clientHeight) / 2); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); pic.style.transform = `translate(${x}px,${y}px) scale(${s})`; box.classList.toggle('zoomed', s > 1.01); };
/** Zoom to `to`, keeping the point under (px, py) where it is. */
const zoom = (to, px, py) => { to = Math.max(1, Math.min(4, to)); const r = view.getBoundingClientRect(), cx = px - r.left - r.width / 2, cy = py - r.top - r.height / 2; x = cx - (cx - x) * to / s; y = cy - (cy - y) * to / s; s = to; place(); };

document.addEventListener('click', e => {
  const a = e.target.closest('a.zoom'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !box.showModal) return;
  e.preventDefault(); from = a; const im = a.querySelector('img'); pic.src = a.getAttribute('href'); pic.alt = im.alt; note.textContent = a.dataset.note || im.alt; s = 1; x = y = 0; place(); box.showModal(); hold('picture', true);
});
box.addEventListener('close', () => { hold('picture', false); touches.clear(); pic.removeAttribute('src'); from?.focus({ preventScroll: true }); });
box.querySelector('.shut').addEventListener('click', () => box.close());
box.addEventListener('click', e => { if ((e.target === box || e.target === view) && moved < 8 && !onPic) box.close(); });
const middle = () => { const p = [...touches.values()]; return [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])]; };
view.addEventListener('pointerdown', e => { if (!touches.size) { moved = 0; onPic = e.target === pic; } touches.set(e.pointerId, [e.clientX, e.clientY]); if (e.target === pic) view.setPointerCapture(e.pointerId); if (touches.size === 2) { gap = middle()[2]; moved = 99; } });
view.addEventListener('pointermove', e => { const p = touches.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; touches.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (touches.size === 2) { const [mx, my, d] = middle(); x += dx / 2; y += dy / 2; zoom(s * d / (gap || d), mx, my); gap = d; } else if (s > 1) { x += dx; y += dy; place(); } });
const lift = e => { if (!touches.delete(e.pointerId)) return; const now = performance.now();
  if (e.type === 'pointerup' && !touches.size && moved < 8 && document.elementFromPoint(e.clientX, e.clientY) === pic) { // a click on a computer, a double tap on a phone
    if (e.pointerType === 'mouse' || now - tapped < 320) { zoom(s > 1 ? 1 : 2.4, e.clientX, e.clientY); tapped = 0; } else tapped = now; } };
view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift);
view.addEventListener('wheel', e => { e.preventDefault(); zoom(s * Math.exp(-e.deltaY * .002), e.clientX, e.clientY); }, { passive: false });
box.addEventListener('keydown', e => { const k = { '+': 1.4, '=': 1.4, '-': 1 / 1.4 }[e.key]; if (k) { const r = view.getBoundingClientRect(); zoom(s * k, r.left + r.width / 2, r.top + r.height / 2); } });
addEventListener('resize', () => box.open && place());

/* ---------- back to top, when the film's own smooth scroll is not running ---------- */
$('#totop').addEventListener('click', e => { if (root.classList.contains('film')) return; e.preventDefault(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });

/* ---------- the closing section arrives as it is scrolled to; ornaments are stitched ---------- */
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver(list => { for (const { isIntersecting, target } of list) if (isIntersecting) { target.classList.add('in'); seen.unobserve(target); } }, { rootMargin: '0px 0px -7% 0px', threshold: .08 });
  const each = (q, f) => document.querySelectorAll(q).forEach(f);
  each('#after .eyebrow,#after-h,.pics .zoom,.partner-note,.rec,.records figure,.links,footer>*', e => { e.classList.add('rise'); seen.observe(e); });
  for (const q of ['.pics .zoom', '.records figure', 'footer>*']) each(q, e => e.style.setProperty('--i', [...e.parentNode.children].indexOf(e)));
  each('.sprig,.hem', e => { e.classList.add('sew'); seen.observe(e); });
}
