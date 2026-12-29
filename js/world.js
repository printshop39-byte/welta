// The set: nine places in one 3D space. film.js moves the camera and the values in `v`; update() applies them.
import * as THREE from '../assets/vendor/three.module.js';
import { makeCloth, makeStitches, makeGuide, pattern, waves, weaveBump } from './embroidery.js';
import { IMAGES, CERTIFICATES, WORKSHOP, YEARS, EXHIBITIONS, SWATCHES } from './content.js';

export const C = { ground: '#F1EADD', indigo: '#1E2B4D', flax: '#E6DDCC', gold: '#96713A', ivory: '#F7F3EB', cream: '#E8DDCB', char: '#302A24' };
export const AT = { photo: [0, 0, 0], craft: [-.3, 1.15, -9], work: [0, 0, -36], real: [38, 0, -36], years: [106, 0, -36], map: [196, 0, -36], certs: [246, 0, -36], home: [300, 0, -36] };
export const YEAR_GAP = 9.5, CERT_GAP = 4.7;
/** Latitude and longitude to a place on the map; the same projection that assets/india.json was drawn with. */
export const onMap = (lat, lon) => [(lon - 82.5) * .388029, (lat - 22.4) * .42];
export const HANG = [0, 13, 28, 43.5]; // centre of each pair of cloths on the line

/** Values the timeline animates. */
export const values = () => ({
  room: 0, photo: 1, cutFade: 1, logo0: 1, craftFold: 1, craftGrow: 0, door: 0,
  fan: 0, pick: 0, print: 0, sew: 0, hoop: 0, join: 0, seam: 0, lens: 0, lensX: 1, show: 0, back: 0,
  real: 0, map: 0, mapLine: 0, again: 0, line: 0, certs: 0, frame: 0, homeGrow: 0, dim: 0, logo: 0, light: 0,
});

/* ---------- letters and numbers as solid shapes ---------- */
function shapes(glyph) {
  const p = new THREE.ShapePath();
  for (const [op, a] of glyph.d) {
    if (op === 'moveTo') p.moveTo(...a[0]);
    else if (op === 'lineTo') p.lineTo(...a[0]);
    else if (op === 'qCurveTo') for (let i = 0; i < a.length - 1; i++) { const c = a[i], n = a[i + 1], last = i === a.length - 2; p.quadraticCurveTo(c[0], c[1], last ? n[0] : (c[0] + n[0]) / 2, last ? n[1] : (c[1] + n[1]) / 2); }
  }
  return p.toShapes(false);
}
function solid(text, font, { size = 1, track = 0, depth = .12, bevel = .012, seg = 10 }, mat) {
  const g = new THREE.Group(); let x = 0;
  for (const ch of text) {
    const geo = new THREE.ExtrudeGeometry(shapes(font[ch]), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * .7, bevelSegments: 3, curveSegments: seg });
    const m = new THREE.Mesh(geo, mat); m.position.x = x; m.castShadow = true; g.add(m); x += font[ch].w + track;
  }
  const w = x - track; g.children.forEach(m => { m.position.x -= w / 2; });
  g.scale.setScalar(size); g.userData.w = w * size;
  return g;
}
function star(mat, r = 1, inner = .42, d = .3) { // the faceted star of the WELTA sign
  const v = [], p = i => { const a = Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? inner * r : r; return [Math.cos(a) * k, Math.sin(a) * k, 0]; };
  for (let i = 0; i < 10; i++) { v.push(...p(i), ...p((i + 1) % 10), 0, 0, d); v.push(...p((i + 1) % 10), ...p(i), 0, 0, -d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

/* ---------- photographs: colours pass through untouched ---------- */
function photoMat(tex, fade = false) {
  return new THREE.ShaderMaterial({
    transparent: true, uniforms: { t: { value: tex }, o: { value: 1 }, b: { value: 1 }, cut: { value: fade ? 1 : 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float o,b,cut;varying vec2 u;void main(){vec4 c=texture2D(t,u);float f=mix(1.,smoothstep(0.,.3,u.y),cut);gl_FragColor=vec4(c.rgb*b,c.a*o*f);}',
  });
}
/** A photograph or film on hanging cloth: pinned at the top, moved by a light wind, with an ivory hem. */
function hangMat(w, h, seed) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { t: { value: null }, on: { value: 0 }, s: { value: new THREE.Vector2(w, h) }, tm: { value: 0 }, drop: { value: 0 }, seed: { value: seed } },
    vertexShader: `uniform float tm,drop,seed;uniform vec2 s;varying vec2 u;varying float sh;
      float wind(vec2 p){float k=1.-p.y;return k*(.16*sin(p.x*3.1+tm*.9+seed)+.09*sin(p.x*6.3-tm*1.3+seed*2.+p.y*2.))+k*k*.22*sin(tm*.6+seed)+(1.-drop)*k*1.6*sin(p.x*9.+seed);}
      void main(){u=uv;float z=wind(uv);sh=(wind(uv+vec2(.02,0.))-z)/.02;vec3 q=position;q.z+=z;q.y=s.y*.5-(s.y*.5-q.y)*mix(.12,1.,drop);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
    fragmentShader: `uniform sampler2D t;uniform float on;uniform vec2 s;varying vec2 u;varying float sh;
      void main(){vec2 e=min(u,1.-u)*s,m=vec2(.15);vec2 c=(u*s-m)/(s-2.*m);vec3 cloth=vec3(1.,.992,.97);float inside=step(m.x,e.x)*step(m.y,e.y);
      vec3 k=mix(cloth,texture2D(t,clamp(c,0.,1.)).rgb,inside*on);
      float d=min(e.x,e.y),r=e.x<e.y?u.y*s.y:u.x*s.x;k=mix(k,vec3(.59,.44,.23),step(abs(d-.075),.012)*step(fract(r*5.),.62));
      gl_FragColor=vec4(k*(1.-clamp(sh*.05,-.05,.07)),1.);}`,
  });
}
/** A sky of warm soft boxes, so gold has something to reflect. */
function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#5a4a34');
  const box = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box('#fff3da', 7, 8, 3, -5, 7, 5); box('#ffeccb', 4, 2, 9, 9, 1, 2); box('#D9CBB8', 2, 9, 5, -8, -2, -5); box('#fff8ec', 3, 10, 1.4, 0, -6, 6);
  box('#fff0d8', .98, 12, 7, 0, 2, 9);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .03).texture; g.dispose(); return t;
}

export async function buildWorld(renderer, onProgress, small) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.ground); scene.fog = new THREE.Fog(C.ground, 30, 74);
  scene.environment = studio(renderer); scene.environmentIntensity = .34;

  /* files */
  const jobs = [IMAGES.founder, IMAGES.room, IMAGES.cutout, IMAGES.macro, ...IMAGES.garments, ...CERTIFICATES.map(c => c.image).filter(Boolean)];
  let done = 0; const tick = () => onProgress(++done / (jobs.length + 4)), tex = {};
  const loader = new THREE.TextureLoader();
  const load = src => new Promise(r => loader.load(src, t => { t.anisotropy = 8; tex[src] = t; tick(); r(); }, undefined, () => { console.warn('missing image', src); tick(); r(); }));
  const json = f => fetch('assets/' + f).then(r => { if (!r.ok) throw Error(f); return r.json(); });
  const [font, india] = await Promise.all([json('glyphs.json'), json('india.json'), ...jobs.map(load), document.fonts?.load('40px "Instrument Serif"').catch(() => 0)]);
  tick();
  const breathe = () => new Promise(r => setTimeout(r)); // lets the loading line move between heavy steps

  /* materials */
  const gold = new THREE.MeshStandardMaterial({ color: '#B79A68', metalness: 1, roughness: .3, envMap: scene.environment, envMapIntensity: .85 });
  const goldFlat = new THREE.MeshStandardMaterial({ color: '#D6B884', metalness: 1, roughness: .32, envMap: scene.environment, envMapIntensity: 1.1, flatShading: true, side: THREE.DoubleSide });
  const ivory = new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: .5, metalness: 0 }), royal = new THREE.MeshStandardMaterial({ color: '#2A3B66', roughness: .5, metalness: 0 });
  const future = new THREE.MeshStandardMaterial({ color: '#EBCB98', metalness: 1, roughness: .26, envMap: scene.environment, envMapIntensity: .98, emissive: '#7A5C34', emissiveIntensity: .3 }); // the year still to come
  const steel = new THREE.MeshStandardMaterial({ color: '#dfe3ea', metalness: 1, roughness: .18, envMap: scene.environment, envMapIntensity: 1.4 });
  const wood = new THREE.MeshStandardMaterial({ color: '#c79a5e', roughness: .55 });

  /* light: one low key that travels with the camera's subject, so thread always casts a shadow */
  const hemi = new THREE.HemisphereLight('#fffaf0', '#b3a9b4', 1.8); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff7ea', 3); key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { near: 1, far: 40, left: -9, right: 9, top: 9, bottom: -9 }); key.shadow.bias = -.0004; key.shadow.normalBias = .012; key.shadow.radius = 3; scene.add(key, key.target);

  const place = (k) => { const g = new THREE.Group(); g.position.set(...AT[k]); scene.add(g); return g; };
  const set = {};

  /* 1. the founder */
  { const g = set.photo = place('photo');
    const room = g.room = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), photoMat(tex[IMAGES.room]));
    // cut-out covers x 80-560, y 270-720 of the 1280 x 720 photograph
    const cut = g.cut = new THREE.Mesh(new THREE.PlaneGeometry(6, 5.625), photoMat(tex[IMAGES.cutout], true)); cut.position.set(-4, -1.6875, .35);
    room.renderOrder = 1; cut.renderOrder = 3;
    const logo = g.logo = solid('WELTA', font.logo, { size: 1.5, track: .42, depth: .16 }, gold.clone()); logo.position.set(2.2, 2.2, -1.2);
    g.edge = frame(16.5, 9.5, .035, gold); g.edge.position.z = .02;
    g.add(room, cut, logo, g.edge); }
  function frame(w, h, r, mat) { const g = new THREE.Group(), b = (l, x, y, v) => { const m = new THREE.Mesh(new THREE.BoxGeometry(v ? r * 2 : l, v ? l : r * 2, r * 2), mat); m.position.set(x, y, 0); g.add(m); }; b(w + r * 2, 0, h / 2); b(w + r * 2, 0, -h / 2); b(h, -w / 2, 0, 1); b(h, w / 2, 0, 1); return g; }

  /* 2. the art: ivory cloth, white work with a little gold */
  await breathe();
  { const g = set.craft = place('craft'), hinge = g.hinge = new THREE.Group(); hinge.position.x = -17; g.add(hinge);
    const inner = new THREE.Group(); inner.position.x = 17; hinge.add(inner);
    const cloth = g.cloth = makeCloth(34, 22, C.flax, { seg: small ? 110 : 170, density: 2.6 });
    const P = pattern(); P.flower(0, 0, 2.1, 9, .2);
    P.vine([[1.6, -1], [3.2, -1.6], [4.6, -.6], [6, .7], [7.6, .4]], { leaf: .85 }); P.flower(8.6, .9, 1.25, 7, .5);
    P.vine([[-.9, 1.7], [-1.7, 3.1], [-.6, 4.3], [1.2, 4.8], [3, 4.2]], { leaf: .8 }); P.flower(4, 4, 1.15, 7, 0); P.flower(5.2, -3.3, 1.35, 8, .3);
    P.vine([[4.2, -3.9], [2.6, -4.6], [1, -4], [-.6, -4.6]], { leaf: .75 }); P.flower(-5, 3.4, 1.3, 8, .4);
    for (let i = 0; i < 46; i++) { const x = Math.sin(i * 7.31) * 11, y = Math.sin(i * 3.77 + 1) * 6.4; if ((x > -1.5 || y > 1.2) && P.st.every((s, k) => k % 5 || Math.hypot(s.x - x, s.y - y) > .8)) P.flower(x, y, .34, 5, i); }
    const st = g.st = makeStitches(P, ['#fffdf7'], { sheen: .42 });
    inner.add(cloth, st); }
  tick(); await breathe();

  /* 3. the process: one cloth, six changes */
  { const g = set.work = place('work');
    g.fan = SWATCHES.map((c, i) => { const m = makeCloth(2.5, 6.4, c, { seg: 26, density: 2.4 }); m.castShadow = true; m.userData.u.uW.value = 5; g.add(m); return m; });
    const W = 13, H = 8.6, cloth = g.cloth = makeCloth(W, H, SWATCHES[2], { seg: small ? 90 : 130, density: 2.4 });
    const P = pattern(); P.flower(0, .2, 1.7, 9, .1);
    for (const s of [1, -1]) { P.vine([[s * 1.6, .3], [s * 2.6, 1.3], [s * 3.8, 1.1], [s * 4.9, 2]], { leaf: .62 }); P.vine([[s * 1.4, -.7], [s * 2.5, -1.8], [s * 3.8, -1.4], [s * 5, -2.4]], { leaf: .62 }); P.flower(s * 5.3, 2.5, .75, 6, .3); P.flower(s * 5.4, -2.9, .75, 6, 0); P.flower(s * 4.4, -.1, .6, 6, .2); }
    for (const y of [3.05, -2.75]) for (const x of [0, -1.25, 1.25, -2.5, 2.5]) P.flower(x, y - Math.abs(x) * .08 * Math.sign(y), x ? .3 : .42, 5, x);
    g.guide = makeGuide(P, '#3A4F86'); g.st = makeStitches(P, ['#ffffff', C.gold], { sheen: .4 });
    // hoop
    const hoop = g.hoop = new THREE.Group(); for (const [r, t] of [[3.15, .1], [3.34, .11]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 90), wood); m.scale.z = 1.7; m.castShadow = true; hoop.add(m); }
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .62, 14), gold); screw.rotation.z = Math.PI / 2; screw.position.set(0, 3.58, 0); hoop.add(screw); hoop.position.set(0, .2, .12);
    // needle and its thread
    const needle = g.needle = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.018, .25], [.034, 1], [.036, 1.7], [.05, 1.9], [.03, 2.05], [0, 2.08]].map(p => new THREE.Vector2(...p)), 10), steel); needle.castShadow = true;
    g.floss = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(1, 0, 0)), 40, .022, 6), new THREE.MeshStandardMaterial({ color: '#fffdf7', roughness: .5 })); g.floss.castShadow = true; g.floss.frustumCulled = false;
    // the piece it is joined to
    const side = g.side = new THREE.Group(), sc = makeCloth(6, H, SWATCHES[2], { seg: 40, density: 2.4 }); side.add(sc);
    const S = pattern(); for (let y = -H / 2 + .2; y < H / 2; y += .3) S.st.push({ x: 0, y, a: Math.PI / 2, l: .2, r: .035, c: 0 }); for (let x = -W / 2; x < W / 2 + 6; x += .3) S.st.push({ x, y: -H / 2 + .28, a: 0, l: .2, r: .035, c: 0 });
    g.seam = makeStitches(S, [C.gold], { sheen: .35 }); g.seam.children; g.seamX = W / 2;
    // stitched along the join: shift the vertical run to the cloth's edge
    { const m = new THREE.Matrix4(); const n = Math.ceil((H - .2) / .3); for (let i = 0; i < n; i++) { g.seam.getMatrixAt(i, m); const y = m.elements[13]; m.elements[12] = W / 2 - .12; m.elements[14] = waves(W / 2 - .12, y) + .03; g.seam.setMatrixAt(i, m); } }
    // inspection lens
    const lens = g.lens = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, .07, 14, 90), gold); ring.castShadow = true;
    const glass = new THREE.Mesh(new THREE.CircleGeometry(1.48, 64), photoMat(tex[IMAGES.macro])); lens.glass = glass; glass.position.z = .01;
    { const uv = glass.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .42 + (uv.getX(i) - .5) * .7, .56 + (uv.getY(i) - .5) * .5); }
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, 2, 16), wood); grip.position.set(1.72, -1.72, 0); grip.rotation.z = Math.PI / 4; lens.add(ring, glass, grip);
    // finished pieces
    g.show = IMAGES.garments.map((s, i) => { const p = new THREE.Group(), im = tex[s]?.image, r = im ? im.width / im.height : .7, h = 6.6, w = 4.4, geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv, k = Math.min(1, (w / h) / r), kv = Math.min(1, r / (w / h));
      for (let j = 0; j < uv.count; j++) uv.setXY(j, .5 + (uv.getX(j) - .5) * k, 1 - (1 - uv.getY(j)) * kv);
      const m = new THREE.Mesh(geo, photoMat(tex[s])); m.renderOrder = 4; const e = frame(w + .3, h + .3, .02, gold); p.add(m, e); p.pic = m; g.add(p); return p; });
    g.add(cloth, g.guide, g.st, hoop, needle, g.floss, side, g.seam, lens); }
  tick(); await breathe();

  /* 4. the journey: numbers on one gold thread */
  { const g = set.years = place('years'), pts = [new THREE.Vector3(-6, 3.4, -1), new THREE.Vector3(-4.7, 2.7, -.5)]; // picks up where the washing line ends
    g.nums = YEARS.map((y, i) => { const n = solid(y, font.serif, { size: 4.4, track: .015, depth: .13, bevel: .01, seg: 12 }, i === YEARS.length - 1 ? future : i % 2 ? gold : royal); n.position.set(i * YEAR_GAP, (i % 2 ? .35 : -.15) - 1.2, i % 2 ? -2.2 : 0); g.add(n);
      pts.push(new THREE.Vector3(i * YEAR_GAP - 3, (i % 2 ? 1.6 : -1.9), i % 2 ? -3 : 1.1), new THREE.Vector3(i * YEAR_GAP + 1.4, (i % 2 ? -1.6 : 1.9), i % 2 ? -1.4 : -1)); return n; });
    pts.push(new THREE.Vector3((YEARS.length - 1) * YEAR_GAP + 8, -.6, 1));
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 520, .035, 7); g.line = new THREE.Mesh(geo, gold); g.line.castShadow = true; g.lineN = geo.index.count; g.line.frustumCulled = false; g.add(g.line); }

  /* 3b. the workshop: her own photographs and films, hung on a golden line */
  await breathe();
  { const g = set.real = place('real'), top = 3.1, pts = []; g.panels = [];
    WORKSHOP.forEach((pair, i) => { const ws = pair.map(m => m.wide || 3.5), total = ws[0] + ws[1] + .9; let x = HANG[i] - total / 2;
      pair.forEach((m, j) => { const w = ws[j], h = m.wide ? w * 9 / 16 : 6.2, mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 40, 30), hangMat(w, h, i * 1.7 + j * 2.4)); mesh.frustumCulled = false;
        const q = { mesh, m, x: x + w / 2 }; mesh.position.set(q.x, top - h / 2, j ? -.5 : 0); mesh.rotation.y = j ? -.05 : .05; g.add(mesh); g.panels.push(q);
        for (const s of [-1, 1]) { const peg = new THREE.Mesh(new THREE.BoxGeometry(.1, .42, .16), wood); peg.position.set(q.x + s * (w / 2 - .28), top + .04, j ? -.5 : 0); g.add(peg); pts.push(new THREE.Vector3(peg.position.x, top + .06, peg.position.z)); }
        x += w + .9; }); });
    pts.unshift(new THREE.Vector3(-16, top + 1.6, -1)); pts.push(new THREE.Vector3(56, top + .5, -.8), new THREE.Vector3(62, top + .3, -1));
    const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .2), 260, .025, 6), gold); rope.frustumCulled = false; g.add(rope); }

  /* 4b. the exhibitions: India as an indigo cloth with a gold edge, and one gold thread through the cities */
  await breathe();
  { const g = set.map = place('map'), top = .3, pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(new THREE.Vector2(a[i], a[i + 1])); return o; };
    const back = makeCloth(50, 44, C.flax, { seg: small ? 70 : 110, density: 2 }); back.position.z = -.5; g.add(back);
    const fabric = new THREE.MeshStandardMaterial({ color: '#1A2D62', roughness: .86, bumpMap: weaveBump(.7), bumpScale: 1.4 });
    for (const a of [india.land, ...india.islands]) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pairs(a)), { depth: top - .03, bevelEnabled: true, bevelThickness: .03, bevelSize: .02, bevelSegments: 1, steps: 1 }), [fabric, gold]); m.castShadow = m.receiveShadow = true; g.add(m); }
    const edge = pairs(india.land).map(p => new THREE.Vector3(p.x, p.y, top)), rim = new THREE.CurvePath(); edge.forEach((p, i) => rim.add(new THREE.LineCurve3(p, edge[(i + 1) % edge.length])));
    g.rim = new THREE.Mesh(new THREE.TubeGeometry(rim, small ? 900 : 1300, .03, 5), goldFlat); g.rimN = small ? 900 : 1300; g.rim.frustumCulled = false; g.add(g.rim);
    const st = [], dash = (a, closed, l, gap, r) => { let left = 0; for (let i = 0; i + 3 < a.length + (closed ? 2 : 0); i += 2) { const x = a[i], y = a[i + 1], X = a[(i + 2) % a.length], Y = a[(i + 3) % a.length], n = Math.hypot(X - x, Y - y); let s = left; for (; s < n; s += l + gap) st.push({ x: x + (X - x) * s / n, y: y + (Y - y) * s / n, a: Math.atan2(Y - y, X - x), l, r, c: r > .02 ? 0 : 1 }); left = s - n; } };
    india.seam.forEach(a => dash(a, true, .15, .11, .022)); india.grid.forEach(a => dash(a, false, .12, .2, .012));
    g.st = makeStitches({ st }, ['#D6B884', '#7F86A6'], { z: top, sheen: .4, light: true, flat: true }); g.st.castShadow = false; g.add(g.st);
    /* the route: up and over from city to city; `ends` is how much of the thread reaches each one */
    const stops = EXHIBITIONS.filter((e, i) => !i || e.city !== EXHIBITIONS[i - 1].city), at = stops.map(e => onMap(e.lat, e.lon)), way = [];
    at.forEach(([x, y], i) => { if (i) { const [X, Y] = at[i - 1], n = Math.hypot(x - X, y - Y); way.push(new THREE.Vector3((x + X) / 2, (y + Y) / 2, top + .3 + n * .24)); } way.push(new THREE.Vector3(x, y, top + .12)); });
    const route = new THREE.CatmullRomCurve3(way, false, 'centripetal'), N = 260, len = route.getLengths((way.length - 1) * 40); g.ends = at.map((_, i) => len[i * 80] / len[len.length - 1]);
    g.route = new THREE.Mesh(new THREE.TubeGeometry(route, N, .042, 8), future); g.routeN = N; g.route.frustumCulled = false; g.add(g.route);
    const ringGeo = new THREE.TorusGeometry(.2, .02, 8, 40), pulseGeo = new THREE.RingGeometry(.9, 1, 48), cone = new THREE.ConeGeometry(.09, .34, 16).rotateX(-Math.PI / 2), ball = new THREE.SphereGeometry(.12, 20, 14);
    const spots = { Kolhapur: [1, 0], Rajkot: [.1, -1], Ahmedabad: [.6, 1], Lucknow: [.45, 1] };
    g.pins = stops.map((e, i) => { const p = new THREE.Group(), [x, y] = at[i], visits = EXHIBITIONS.filter(o => o.city === e.city), tip = new THREE.Mesh(cone, future), head = new THREE.Mesh(ball, future), ring = new THREE.Mesh(ringGeo, future);
      tip.position.z = .2; head.position.z = .42; p.add(tip, head, ring); p.position.set(x, y, top + .02);
      if (visits.length > 1) { p.second = new THREE.Mesh(new THREE.TorusGeometry(.33, .016, 8, 48), future); p.add(p.second); }
      p.pulse = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color: '#F0D9A8', transparent: true, depthWrite: false })); p.pulse.position.z = .015; p.add(p.pulse);
      p.label = tag(e.city, [...new Set(visits.map(o => o.date.slice(-4)))].join(' · ')); const [dx, dy] = spots[e.city] || [1, 0]; p.label.position.z = top + .75; p.label.userData.at = [dx, dy]; g.add(p, p.label); return p; }); }
  function tag(city, years) { const k = document.createElement('canvas'), x = k.getContext('2d'), big = '400 84px "Instrument Serif",serif', sm = '600 48px Manrope,sans-serif'; x.font = big; const a = x.measureText(city).width; x.font = sm; const b = x.measureText(years).width; k.width = Math.ceil(a + b + 116); k.height = 128;
    x.fillStyle = '#17213D'; x.strokeStyle = '#D6B884'; x.lineWidth = 4; x.beginPath(); x.roundRect(3, 3, k.width - 6, 122, 61); x.fill(); x.stroke(); x.textBaseline = 'alphabetic'; x.fillStyle = '#F7F3EB'; x.font = big; x.fillText(city, 44, 91); x.fillStyle = '#EBCB98'; x.font = sm; x.fillText(years, 44 + a + 26, 85);
    const t = new THREE.CanvasTexture(k); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, fog: false })); s.renderOrder = 6; s.userData.r = k.width / k.height; return s; }

  /* 5. records: a card for each, with the supplied certificate image on it when there is one */
  { const g = set.certs = place('certs');
    g.cards = CERTIFICATES.map((c, i) => { const p = new THREE.Group(); const w = 3.9, h = 4.68, t = label(c, tex[c.image]?.image);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat(t)); m.position.z = .06; const back = new THREE.Mesh(new THREE.BoxGeometry(w + .02, h + .02, .1), ivory); back.castShadow = true; const e = frame(w + .34, h + .34, .02, gold); p.add(back, m, e); g.add(p); return p; }); }
  function label(c, im) { const k = document.createElement('canvas'); k.width = 780; k.height = 936; const x = k.getContext('2d'); x.fillStyle = '#FFFDF8'; x.fillRect(0, 0, 780, 936);
    x.strokeStyle = C.gold; x.lineWidth = 5; x.setLineDash([20, 12]); x.strokeRect(38, 38, 704, 860); x.fillStyle = C.char; const step = im ? 76 : 108; x.font = `400 ${im ? 80 : 112}px "Instrument Serif",serif`; x.textBaseline = 'alphabetic';
    let line = '', y = im ? 134 : 200; for (const w of c.title.split(' ')) { if (line && x.measureText(line + ' ' + w).width > 600) { x.fillText(line, 90, y); y += step; line = w; } else line = line ? line + ' ' + w : w; } x.fillText(line, 90, y);
    if (im) { const top = 246, k = Math.min(600 / im.width, (786 - top) / im.height), w = im.width * k, h = im.height * k, X = 90, Y = top; x.drawImage(im, X, Y, w, h); x.setLineDash([]); x.lineWidth = 2; x.strokeRect(X, Y, w, h); }
    x.font = '600 48px Manrope,sans-serif'; x.fillStyle = C.char; if (im) x.font = '600 42px Manrope,sans-serif'; if (c.date) x.fillText(c.date, 90, im ? 854 : 826);
    const t = new THREE.CanvasTexture(k); t.anisotropy = 8; return t; }

  /* 6 and 7. the photograph on the finished cloth, then the name */
  await breathe();
  { const g = set.home = place('home'), W = innerWidth < innerHeight ? 46 : 72, H = innerWidth < innerHeight ? 84 : 40, cloth = g.cloth = makeCloth(W, H, C.indigo, { seg: small ? 90 : 130, density: 1.8 }); cloth.position.z = -.35;
    const P = pattern(), corner = (sx, sy) => { const dy = sy > 0 ? -.8 : 0; P.flower(sx * 10.95, sy * 7.6 + dy, 1.8, 9, .2, 0); if (sy > 0) P.vine([[sx * 9.6, 6.6], [sx * 7.4, 5.8], [sx * 5, 6.5], [sx * 2.2, 5.8], [0, 6.2]], { leaf: .8, c: 1 }); P.vine([[sx * 11.2, sy * 5.8 + dy], [sx * 10.8, sy * 4], [sx * 11.6, sy * 2], [sx * 10.7, 0]], { leaf: .75, c: 1 }); P.flower(sx * 14.6, sy * 4.8, 1.1, 7, .4, 1); P.flower(sx * (sy > 0 ? 8 : 14.4), sy * (sy > 0 ? 9.6 : 8.6), 1.1, 7, .1, 1); };
    corner(-1, 1); corner(1, 1); corner(1, -1); corner(-1, -1); P.flower(0, 6.4, 1.05, 8, 0, 0);
    g.st = makeStitches(P, ['#fffaf0', '#DDBB7C'], { z: -.35, sheen: .4, light: true }); g.st.material.transparent = true;
    const ph = g.ph = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), photoMat(tex[IMAGES.founder])); ph.position.z = .25; ph.renderOrder = 2; g.edge = frame(16.5, 9.5, .05, goldFlat); g.edge.position.z = .25;
    const logo = g.logo = new THREE.Group(), bright = gold.clone(), word = solid('WELTA', font.logo, { size: 4.6, track: .42, depth: .2, bevel: .014, seg: 16 }, bright); bright.color.set('#E3C795'); bright.envMapIntensity = 1.15; const reg = solid('™', font.logo, { size: 1.2, depth: .1 }, bright); reg.position.set(word.userData.w / 2 + .75, 2.38, 0);
    const s = g.star = star(goldFlat, 1.75); s.position.set(0, 6.6, .3); logo.add(word, reg, s); logo.traverse(o => { o.castShadow = false; }); logo.userData.w = word.userData.w; logo.position.set(0, .4, 20); g.add(cloth, g.st, ph, g.edge, logo); }

  /* a little gold dust, near the camera only */
  const N = small ? 46 : 80, dp = new Float32Array(N * 3), ds = new Float32Array(N); for (let i = 0; i < N; i++) { dp.set([Math.sin(i * 12.9) * 9, Math.sin(i * 78.2) * 6, Math.sin(i * 37.7) * 7], i * 3); ds[i] = .5 + .5 * Math.abs(Math.sin(i * 4.1)); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('s', new THREE.BufferAttribute(ds, 1));
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 1 }, tm: { value: 0 }, o: { value: 1 } },
    vertexShader: 'attribute float s;uniform float px,tm;varying float v;void main(){vec3 q=position;q.x+=sin(tm*.13+position.y*2.)*.5;q.y+=sin(tm*.17+position.x*1.7)*.4;vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;v=s*smoothstep(1.,3.,-p.z);gl_PointSize=px*.05*s/-p.z;}',
    fragmentShader: 'uniform float o;varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.89,.74,.45,o*v*.6*smoothstep(.5,.05,d));}' })); dust.frustumCulled = false; dust.renderOrder = 9; scene.add(dust);

  /* ---------- apply the timeline values ---------- */
  const tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  let lastSew = -1;
  /* is the wordmark in the header over the indigo of the map? */
  const eye = new THREE.Vector3();
  function overMap(camera, nx, ny) {
    if (!set.map.visible) return false; eye.set(nx, ny, .5).unproject(camera).sub(camera.position); const k = (AT.map[2] + .3 - camera.position.z) / eye.z, x = camera.position.x + eye.x * k - AT.map[0], y = camera.position.y + eye.y * k, a = india.land; let inside = false;
    for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) if (a[i + 1] > y !== a[j + 1] > y && x < (a[j] - a[i]) * (y - a[i + 1]) / (a[j + 1] - a[i + 1]) + a[i]) inside = !inside;
    return inside;
  }
  /* the loose thread behind the needle: one tube, bent in place, so sewing allocates nothing */
  const fp = Array.from({ length: 5 }, () => new THREE.Vector3()), fc = new THREE.CatmullRomCurve3(fp), a0 = new THREE.Vector3(), a1 = new THREE.Vector3(), side = new THREE.Vector3(), over = new THREE.Vector3(), out = new THREE.Vector3(), ref = new THREE.Vector3(0, 0, 1);
  function flossAlong(x, y, e) {
    fp[0].copy(e); fp[1].set(e.x + .7, e.y - .1, e.z + .5); fp[2].set(e.x + 1.5, e.y - 1.1, e.z + .3); fp[3].set(x + 3.2, y - 1.6, .6); fp[4].set(6.4, -4.6, .3);
    const g = set.work.floss.geometry, p = g.attributes.position, q = g.attributes.normal;
    for (let i = 0, n = 0; i <= 40; i++) {
      fc.getPoint(i / 40, a0); fc.getPoint(Math.min(1, i / 40 + .01), a1); if (i === 40) { fc.getPoint(.99, a1); a1.sub(a0).negate(); } else a1.sub(a0);
      side.crossVectors(a1, ref).normalize(); over.crossVectors(side, a1).normalize();
      for (let j = 0; j <= 6; j++, n++) { const t = j / 6 * Math.PI * 2; out.copy(side).multiplyScalar(Math.cos(t)).addScaledVector(over, Math.sin(t)); q.setXYZ(n, out.x, out.y, out.z); p.setXYZ(n, a0.x + out.x * .022, a0.y + out.y * .022, a0.z + out.z * .022); }
    }
    p.needsUpdate = q.needsUpdate = true;
  }
  /* films are fetched only when the chapter is near, and only those in view play */
  const asked = new Set(), ask = q => { if (asked.has(q)) return; asked.add(q); loader.load(q.m.image, t => { t.anisotropy = 8; if (!q.film) q.mesh.material.uniforms.t.value = t; q.mesh.material.uniforms.on.value = 1; }, undefined, () => console.warn('missing image', q.m.image)); };
  function roll(q, on) {
    if (!q.m.video) return;
    if (on && !q.el) { const e = q.el = document.createElement('video'); Object.assign(e, { muted: true, loop: true, playsInline: true, preload: 'auto', src: q.m.video }); e.setAttribute('playsinline', '');
      e.addEventListener('playing', () => { if (!q.film) { q.film = new THREE.VideoTexture(e); q.mesh.material.uniforms.t.value = q.film; } q.mesh.material.uniforms.on.value = 1; }); }
    if (q.el && on !== q.on) { q.on = on; if (on) q.el.play().catch(() => { q.on = false; q.wait = performance.now() + 1500; }); else q.el.pause(); }
  }
  function update(v, cam, t, layout, time, px) {
    const { photo, craft, work, real, map, years, certs, home } = set;
    photo.visible = v.photo > .002; craft.visible = v.craftFold < 1 && v.door < 1; work.visible = v.fan > 0 && v.show < 2; years.visible = v.line > 0 && v.line < 2; certs.visible = v.certs > 0 && v.certs < 2; home.visible = v.frame > 0; map.visible = v.map > 0 && v.map < 2;
    if (map.visible) {
      const m = Math.min(1, v.map), big = cam.d * (layout.portrait ? .0225 : layout.aspect > 1.95 ? .036 : .0265), leg = Math.min(map.ends.length - 1, v.mapLine), i = Math.min(map.ends.length - 2, Math.floor(leg)), reach = map.ends[i] + (map.ends[i + 1] - map.ends[i]) * (leg - i);
      map.rim.geometry.setDrawRange(0, Math.floor(map.rimN * m) * 30); map.st.userData.u.uGrow.value = m; map.route.geometry.setDrawRange(0, Math.floor(map.routeN * reach) * 48); map.route.visible = leg > .002;
      map.pins.forEach((p, k) => { const on = k ? sm(k - .12, k, leg) : sm(.75, 1, m); p.visible = p.label.visible = on > .01; p.scale.setScalar(on * (layout.portrait ? 1.15 : 1)); p.label.material.opacity = on; const [dx, dy] = p.label.userData.at, wide = big * p.label.userData.r; p.label.position.x = p.position.x + dx * (wide / 2 + .42); p.label.position.y = p.position.y + dy * (big / 2 + .42); p.label.scale.set(wide, big, 1);
        if (p.second) p.second.scale.setScalar(Math.max(.001, v.again)); const w = (time * .42 + k * .27) % 1; p.pulse.scale.setScalar(.3 + w * .75); p.pulse.material.opacity = time ? (1 - w) * .7 : .35; });
    } real.visible = v.real > 0 && v.real < 2;
    if (v.sew > .2 || v.line > 0) real.panels.forEach(ask);
    real.panels.forEach((q, i) => { const near = real.visible && Math.abs(cam.x - AT.real[0] - q.x) < cam.d * .36 * layout.aspect + 5; q.mesh.visible = near || !layout.portrait; if (!q.wait || performance.now() > q.wait) roll(q, near && time > 0 && !document.hidden);
      if (real.visible) { const u = q.mesh.material.uniforms; u.tm.value = time; u.drop.value = sm(i < 4 ? i * .1 : 0, i < 4 ? .6 + i * .1 : .3, Math.min(1, v.real)); } });
    if (photo.visible) {
      photo.room.material.uniforms.o.value = v.room * v.photo; photo.cut.material.uniforms.o.value = v.photo; photo.cut.material.uniforms.cut.value = 1 - v.room; photo.cut.position.z = .35 * (1 - v.room * .55);
      photo.logo.visible = v.logo0 > .01; photo.logo.scale.setScalar(layout.logo0[2] * (.9 + .1 * v.logo0)); photo.logo.position.set(layout.logo0[0], layout.logo0[1], -1.2 - (1 - v.logo0) * 5); photo.logo.children.forEach(m => { m.material.transparent = true; m.material.opacity = v.logo0; });
      photo.edge.visible = v.room > .5 && v.photo > .5; photo.edge.scale.setScalar(1 + (1 - sm(.5, 1, v.room)) * .12);
    }
    if (craft.visible) { craft.cloth.userData.u.uFold.value = v.craftFold; craft.st.userData.u.uGrow.value = v.craftGrow; craft.hinge.rotation.y = -v.door * 1.75; craft.hinge.position.x = -17 - v.door * 8; }
    if (work.visible) {
      const spread = layout.portrait ? 1.75 : 2.75;
      work.fan.forEach((m, i) => { const k = i - 2.5, chosen = i === 2, out = chosen ? 0 : v.pick; m.visible = v.pick < 1; m.position.set(k * spread * v.fan + Math.sign(k) * out * 16, .2 - Math.abs(k) * .18, -Math.abs(k) * .7 - out * 3 - (1 - v.fan) * 5); m.rotation.y = -k * .16 * v.fan - Math.sign(k) * out * 1.2; m.userData.u.uFold.value = .16 * (1 - (chosen ? v.pick : 0));
        if (chosen) { const p = sm(0, 1, v.pick); m.position.x = k * spread * (1 - p); m.position.z *= 1 - p; m.rotation.y *= 1 - p; m.scale.set(1 + p * 4.2, 1 + p * .344, 1); } });
      const on = v.pick >= 1, back = -v.back * 7; work.cloth.visible = work.guide.visible = work.st.visible = on; work.cloth.position.z = work.guide.position.z = work.st.position.z = back;
      work.guide.userData.u.uGrow.value = v.print; work.guide.userData.u.uFade.value = 1 - sm(.55, 1, v.sew) * .92; work.guide.userData.u.uPx.value = px; work.st.userData.u.uGrow.value = v.sew;
      work.hoop.visible = v.hoop > .01; work.hoop.position.z = .12 + (1 - v.hoop) * 7; work.hoop.rotation.z = (1 - v.hoop) * 1.2;
      const sewing = v.sew > .002 && v.sew < .999; work.needle.visible = work.floss.visible = sewing;
      if (sewing && Math.abs(v.sew - lastSew) > 1e-5) { lastSew = v.sew;
        const st = work.st.userData.path, f = v.sew * (st.length - 1), i = Math.floor(f), a = st[i], b = st[Math.min(st.length - 1, i + 6)], x = a.x + (b.x - a.x) * .5, y = a.y + (b.y - a.y) * .5, dip = Math.abs(Math.sin(f * .16)), z = waves(x, y) + .04 + dip * .5;
        work.needle.position.set(x, y, z); dir.set(.55, .5, 1.15).normalize(); work.needle.quaternion.setFromUnitVectors(up, dir);
        tmp.copy(dir).multiplyScalar(1.95).add(work.needle.position);
        flossAlong(x, y, tmp); }
      work.side.visible = v.join > .005; work.side.position.set(6.5 + 3 + (1 - v.join) * 9, 0, back); work.side.children[0].userData.u.uFold.value = (1 - v.join) * .5; work.seam.userData.u.uGrow.value = v.seam; work.seam.visible = v.seam > 0; work.seam.position.z = back;
      work.lens.visible = v.lens > .01; work.lens.position.set(v.lensX * 4.2, .3 + Math.sin(v.lensX * 2) * .8, 1 + (1 - v.lens) * 7); work.lens.rotation.set(-.08, v.lensX * .12, 0);
      const s = Math.min(1, v.show); work.show.forEach((p, i) => { const k = i - 1, q = sm(i * .16, .68 + i * .16, s); p.visible = q > 0; p.position.set(k * layout.show, (1 - q) * -11 + .1, 2.6 - Math.abs(k) * .9); p.rotation.y = -k * .2; p.pic.material.uniforms.o.value = q; });
    }
    if (years.visible) { years.line.geometry.setDrawRange(0, Math.floor(years.lineN * Math.min(1, v.line) / 21) * 21); years.nums.forEach((n, i) => { const d = Math.abs(cam.x - AT.years[0] - i * YEAR_GAP); n.rotation.y = THREE.MathUtils.clamp((cam.x - AT.years[0] - i * YEAR_GAP) * -.045, -.5, .5); n.visible = d < 30; }); }
    if (certs.visible) certs.cards.forEach((p, i) => { const k = i - (certs.cards.length - 1) / 2, q = sm(i * .1, .6 + i * .1, Math.min(1, v.certs)); p.position.set(k * CERT_GAP, (1 - q) * -9 + Math.sin(time * .5 + i) * .05, -Math.abs(k) * .5); p.rotation.y = -k * .13 + (1 - q) * .9; });
    if (home.visible) { home.st.userData.u.uGrow.value = v.homeGrow; home.st.material.opacity = 1 - v.dim * .9; home.st.castShadow = v.dim < .3; home.ph.material.uniforms.o.value = 1 - sm(0, .7, v.dim); home.ph.visible = v.dim < .7; home.logo.visible = v.logo > .002; home.logo.scale.setScalar(layout.logo); home.logo.rotation.y = (1 - v.logo) * -1.1; home.logo.position.y = layout.logoY + (1 - v.logo) * -3; home.star.rotation.y = (1 - v.logo) * 5 + Math.sin(time * .4) * .16; home.edge.visible = v.dim < .35; hemi.intensity = 1.55 - v.dim * .75; } else hemi.intensity = 1.5;
    hemi.color.set(home.visible ? '#dfe5ff' : '#fffaf0'); hemi.groundColor.set(home.visible ? '#8f9ddb' : '#b3a9b4'); // cool sky keeps the indigo cloth royal, not grey
    scene.fog.near = home.visible ? 90 : Math.max(30, cam.d * 1.25); scene.fog.far = scene.fog.near + 44;
    /* key light follows; `light` lowers it towards the cloth to bring the threads out */
    tmp.set(cam.x, cam.y, cam.z); const side = v.light; key.target.position.copy(tmp); key.position.set(tmp.x - 9, tmp.y + 7 - side * 3, tmp.z + 9 - side * 4.6); key.intensity = 2 + side * .7 - v.dim * .9;
    const r = Math.min(12, Math.max(4.5, cam.d * .75)), sc = key.shadow.camera; if (Math.abs(sc.right - r) > .4) { sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.updateProjectionMatrix(); }
    dust.position.copy(tmp); dust.material.uniforms.tm.value = time; dust.material.uniforms.px.value = px;
  }
  tick();
  return { scene, update, set, overMap };
}
