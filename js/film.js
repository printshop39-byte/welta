// The film timeline. One unit = one screen of scrolling. Moves are steep between scenes and still where people read.
import { gsap } from '../assets/vendor/gsap/index.js';
import { CERTIFICATES, EXHIBITIONS, YEARS } from './content.js';
import { AT, YEAR_GAP, CERT_GAP, HANG, onMap, values } from './world.js';

export const FOV = 34;
const T2 = 2 * Math.tan(FOV * Math.PI / 360);

/** Placement that depends on the shape of the window. */
export function layoutFor(aspect) {
  const portrait = aspect < 1;
  return { portrait, aspect,
    logo0: portrait ? [-3.95, 1.42, .52] : [1.5, .75, .56],
    show: portrait ? 3.3 : 5.3, logo: portrait ? .5 : .66, logoY: portrait ? 1.2 : .6 };
}

export function buildFilm(L, caps) {
  const p = L.portrait, v = values(), cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, d: 10, ox: 0, oy: 0 }, marks = {};
  /** distance at which a w x h area fits the given share of the window */
  const D = (w, h, sw = 1, sh = 1) => Math.max(h / sh / T2, w / sw / T2 / L.aspect);
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const go = (at, dur, to, ease = 'power2.inOut') => tl.to(cam, { ...to, duration: dur, ease }, at);
  const set = (at, dur, to, ease = 'power1.inOut') => tl.to(v, { ...to, duration: dur, ease }, at);
  const cap = (name, a, b, stay) => { marks[name] = (a + (stay ? 1.1 : (b - a) * .45)); const el = caps[name];
    if (a <= 0) tl.set(el, { autoAlpha: 1, y: 0 }, 0); else tl.fromTo(el, { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: .24, ease: 'power2.out' }, a);
    if (!stay) tl.to(el, { autoAlpha: 0, y: -26, duration: .2, ease: 'power2.in' }, b - .2); };

  /* 1. Founder: out of the dark, a slow push in */
  const P0 = p ? { x: -3.95, y: -1.0, d: D(5.3, 5.6, .98, .48), ox: 0, oy: -.17 } : { x: -3.9, y: -1.32, d: D(6, 6.35, .5, 1), ox: -.235, oy: 0 };
  Object.assign(cam, P0, { d: P0.d * 1.08 });
  go(0, 1.05, { d: P0.d * .97 }, 'none'); cap('founder', 0, 1.15); marks.founder = 0;
  /* the dark turns out to be her office */
  set(.95, .6, { logo0: 0 }); set(1.1, .55, { room: 1 });
  go(1.05, .95, { x: p ? -2.2 : 0, y: 0, d: p ? D(11.4, 9, 1, .7) : D(17.4, 10.4, .92, .84), ox: 0, oy: 0 });
  /* into the embroidery poster on her wall */
  go(2.25, 1.1, { x: -.3, y: 1.15, d: 1.5 }, 'power2.in');
  set(3.02, .33, { photo: 0 }, 'power1.in');

  /* 2. The art of Indian craft */
  set(2.6, 1.1, { craftFold: 0 }, 'power2.out'); set(3.0, .8, { light: 1 });
  go(3.35, .45, { z: AT.craft[2], d: 11 }, 'power2.out');
  set(3.3, 1.75, { craftGrow: 1 });
  go(3.8, .95, p ? { x: AT.craft[0] + .4, y: AT.craft[1] + .6, d: 11.5, yaw: -.42, pitch: -.3, oy: -.17 } : { x: AT.craft[0] + .7, y: AT.craft[1] + .1, d: 7.4, yaw: -.62, pitch: -.34, ox: .22, oy: -.05 });
  go(4.75, .65, { x: AT.craft[0] - (p ? 0 : .3), yaw: -.46 }, 'none');
  cap('craft', 3.95, 5.4);

  /* 3. The creative process */
  set(5.3, .75, { door: 1 }, 'power2.in'); set(5.35, .5, { light: .35 });
  tl.set(v, { fan: .001 }, 5.3); set(5.5, .75, { fan: 1 }, 'power2.out');
  go(5.35, .9, { x: 0, y: -.1, z: AT.work[2], yaw: 0, pitch: .02, ox: 0, oy: -.08, d: p ? D(12, 7.6, 1, .62) : D(17.5, 8.4, .92, .74) });
  cap('p1', 6.1, 7.0);
  set(6.8, .6, { pick: 1 }, 'power2.inOut');
  const cl = p ? { d: D(9.4, 9, 1, .62), oy: -.1 } : { d: D(13.4, 9, .86, .78), oy: -.085 };
  go(6.9, .55, { y: 0, pitch: -.12, yaw: .1, ...cl });
  set(7.2, .8, { print: 1 }); set(7.2, .6, { light: .7 });
  cap('p2', 7.25, 8.1);
  set(8.0, .4, { hoop: 1 }, 'power2.out');
  go(8.0, .6, { x: .2, y: .1, d: p ? D(7.4, 7.6, 1, .56) : D(9, 9.6, .8, .84), yaw: -.34, pitch: -.24, ox: p ? 0 : .06, oy: p ? -.14 : -.1 });
  set(8.35, 1.05, { sew: 1 }); set(8.2, .5, { light: 1 });
  go(8.7, .65, { yaw: -.18 }, 'none');
  cap('p3', 8.45, 9.45);
  set(9.4, .35, { hoop: 0 }, 'power2.in'); set(9.4, .55, { join: 1 }, 'power2.out'); set(9.85, .5, { seam: 1 });
  go(9.4, .6, { x: 5.6, y: -1.0, d: p ? D(6.4, 7, 1, .6) : D(8.4, 6.6, .8, .8), yaw: .34, pitch: -.24, ox: p ? 0 : .1, oy: -.1 });
  cap('p4', 9.6, 10.5);
  go(10.45, .5, { x: .6, y: .1, d: p ? D(8, 8, 1, .6) : D(13.4, 9.4, .86, .7), yaw: 0, pitch: -.05, ox: 0, oy: -.09 });
  set(10.45, .4, { lens: 1 }, 'power2.out'); set(10.75, .75, { lensX: -.8 }, 'sine.inOut');
  cap('p5', 10.65, 11.5);
  set(11.45, .3, { lens: 0 }, 'power2.in'); set(11.45, .6, { back: 1 }); set(11.5, .75, { show: 1 }); set(11.4, .5, { light: .2 });
  go(11.45, .7, { x: 0, y: 0, z: AT.work[2] + 2, yaw: 0, pitch: 0, d: p ? D(8.6, 7.4, 1, .6) : D(16, 7.4, .94, .66), oy: -.065 });
  cap('p6', 11.9, 12.75);

  /* 3b. The workshop: along the line of cloths. S is how long this chapter lasts */
  const [wx, , wz] = AT.real, w0 = 12.65, stop = 1.25, S = stop * 4;
  tl.set(v, { real: .001 }, w0 - .1); set(w0 + .1, 1.1, { real: 1 }, 'power2.out'); tl.set(v, { show: 2 }, w0 + .7);
  const low = L.aspect > 1.95; // a phone on its side: keep the cloths clear of the header
  HANG.forEach((x, i) => {
    const a = w0 + i * stop, wide = i === 2, half = p ? (wide ? 2.6 : 2.2) : 0, at = wx + x - (p && wide ? 3.45 : 0);
    go(a, i ? .5 : .75, { x: at - half, y: wide ? (p ? .57 : .75) : 0, z: wz, yaw: i % 2 ? .16 : -.16, pitch: .02, ox: 0, oy: p ? -.1 : low ? -.045 : -.075, d: p ? (wide ? D(5.4, 5.06, 1, .56) : D(4.3, 6.4, .97, .62)) : (wide ? D(low ? 19 : 16.4, 5.4, .9, .68) : D(9, 6.6, .9, low ? .6 : .74)) });
    if (p) go(a + .78, .3, { x: at + half, yaw: i % 2 ? -.06 : .06 }); else go(a + (i ? .5 : .75), stop - (i ? .5 : .75), { yaw: i % 2 ? .04 : -.04 }, 'none');
    cap('w' + i, a + (i ? .36 : .55), a + stop - .02);
  });
  tl.set(v, { real: 2 }, w0 + S + .7);

  /* 4. The journey */
  const [yx, , yz] = AT.years, yd = p ? D(7.6, 6, .94, .5) : D(12.5, 6.6, .9, .74);
  tl.set(v, { line: .01 }, S + 12.3); set(S + 12.6, 4.15, { line: 1 });
  go(S + 12.7, .75, { x: yx, y: 0, z: yz, d: yd, yaw: -.22, pitch: .03, oy: -.06 }, 'power2.inOut');
  for (let i = 0; i < YEARS.length; i++) {
    const a = S + 13.35 + i * .56;
    if (i) go(a - .16, .34, { x: yx + i * YEAR_GAP, z: yz + (i % 2 ? -2.2 : 0), yaw: i % 2 ? .2 : -.2 }, 'power2.inOut');
    cap('y' + i, a + .04, a + .52); marks['y' + i] = a + .3;
  }

  /* 4b. Exhibitions: the whole country, then city by city, then the whole journey */
  const [mx, , mz] = AT.map, ms = S + 17.25, place = e => onMap(e.lat, e.lon), tour = 1.02;
  const wide = p ? { x: mx, y: 0, d: D(L.aspect > .52 ? 13.9 : 12.4, 13.6, 1, .56), ox: 0, oy: L.aspect > .52 ? -.15 : -.14 } : { x: mx + .3, y: -.1, d: D(20, 12.4, .95, .88), ox: .15, oy: 0 };
  tl.set(v, { map: .001 }, ms - .35); set(ms + .1, 1, { map: 1 }); set(ms, .6, { light: .45 }); tl.set(v, { line: 2 }, ms + .7);
  go(ms - .05, .85, { ...wide, z: mz, yaw: -.3, pitch: -.3 });
  cap('mt', ms + .6, ms + 1.5); marks.m0 = ms + 1.02;
  EXHIBITIONS.forEach((e, i) => {
    const a = ms + 1.45 + i * tour, [x, y] = place(e), same = i && EXHIBITIONS[i - 1].city === e.city, last = i === EXHIBITIONS.length - 1, start = marks.m0;
    if (!same) go(a, .55, p ? { x: mx + (e.state === 'Gujarat' ? -3.4 : last ? -1.35 : x + .75), y: y + .1, d: D(last ? 8.2 : 6.7, 6.4, 1, .5), oy: -.17, yaw: i % 2 ? .1 : -.14, pitch: -.3 } : { x: mx + x + (last ? .1 : .5), y: y + .2, d: D(15.5, 8.6, .95, .9), ox: last ? .2 : .16, oy: 0, yaw: i % 2 ? .1 : -.2, pitch: -.34 });
    else { set(a, .4, { again: 1 }, 'back.out(2)'); go(a, tour - .1, { yaw: .02 }, 'none'); }
    if (i && !same) { const leg = new Set(EXHIBITIONS.slice(0, i + 1).map(o => o.city)).size - 1; set(a + .02, .55, { mapLine: leg }, 'power1.inOut'); }
    cap(e.id, a + (same ? .02 : .28), a + tour + (last ? 1.05 : 0)); marks.m0 = start;
    if (last) go(a + tour - .05, .7, { ...wide, yaw: .12, pitch: -.22 });
  });

  /* 5. Records */
  const [cx, , cz] = AT.certs, cs = ms + 1.45 + EXHIBITIONS.length * tour + 1.15, n = CERTIFICATES.length, more = p ? Math.max(0, n - 4) * .38 : 0;
  tl.set(v, { certs: .001 }, cs - .25); set(cs - .2, 1, { certs: 1 }, 'power1.out');
  go(cs - .1, .75, { x: cx + (p ? -(n - 1) / 2 * CERT_GAP : 0), y: p ? -.2 : -.45, z: cz, yaw: 0, pitch: 0, d: p ? D(4.6, 6, .92, .6) : D(n * CERT_GAP + .8, 7.2, .92, .8), oy: p ? .06 : .05, ox: 0 });
  tl.set(v, { map: 2 }, cs + .7); set(cs, .5, { light: .2 });
  if (p) for (let i = 1; i < n; i++) go(cs + .55 + i * .38, .3, { x: cx + (i - (n - 1) / 2) * CERT_GAP });
  cap('learn', cs + .4, cs + 2 + more); marks.learn = cs + 1;

  /* 6. Founder statement: the long pull back */
  const [hx, , hz] = AT.home, hs = cs + 1.95 + more;
  tl.set(v, { frame: 1 }, hs - .15); set(hs + .3, 1.1, { homeGrow: 1 }); set(hs, .6, { light: .5 });
  go(hs - .1, .7, { x: hx - 3.2, y: -.7, z: hz, d: p ? D(5.4, 6) : D(9, 5.2), oy: 0, pitch: 0 });
  tl.set(v, { certs: 2 }, hs + .6);
  go(hs + .7, .95, { x: hx, y: 0, d: p ? D(17.5, 11, 1, .5) : D(30, 19.4, 1, 1), oy: p ? -.1 : -.1 });
  cap('purpose', hs + 1.35, hs + 2.45); marks.purpose = hs + 1.9;

  /* 7. The name */
  const fs = hs + 2.35;
  set(fs, .7, { dim: 1 }); set(fs + .1, .8, { logo: 1 }, 'power2.out'); set(fs, .6, { light: 0 });
  go(fs, .95, { z: hz + 20, y: L.logoY + 1.9, d: p ? D(13.4, 8, .9, .44) : D(19, 9, .8, .62), oy: p ? -.17 : -.12 }, 'power2.inOut');
  cap('final', fs + .65, 0, true); marks.final = fs + 1.15;
  tl.set({}, {}, fs + 1.6);
  tl.progress(1).progress(0); // records every starting value, so scrolling back is exact
  return { tl, cam, v, marks, dark: t => t > hs + .27 && t < hs + .44 || t > hs + (p ? .92 : 1.15), length: tl.duration() };
}
