// Real 3D embroidery: every stitch is its own small thread, laid on the cloth in sewing order.
import * as THREE from '../assets/vendor/three.module.js';

/* ---------- cloth surface: the same function in JS and GLSL, so stitches sit exactly on the cloth ---------- */
export const waves = (x, y) => 0.10 * Math.sin(x * 0.55 + y * 0.32) + 0.06 * Math.sin(x * 0.21 - y * 0.83 + 1.7) + 0.02 * Math.sin(x * 1.9 + y * 1.3);
const WAVES = `float waves(vec2 p){return .10*sin(p.x*.55+p.y*.32)+.06*sin(p.x*.21-p.y*.83+1.7)+.02*sin(p.x*1.9+p.y*1.3);}`;

/* ---------- textures drawn in code ---------- */
function canvasTexture(size, draw, repeat, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function weave(ctx, n) { // plain muslin weave as a height map
  const im = ctx.createImageData(n, n), cells = 64;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * cells, v = y / n * cells, a = Math.floor(u) + Math.floor(v);
    const fu = u % 1 - .5, fv = v % 1 - .5;
    const over = a % 2 ? Math.cos(fv * Math.PI) * (1 - fu * fu * .7) : Math.cos(fu * Math.PI) * (1 - fv * fv * .7);
    const slub = Math.sin(Math.floor(v) * 12.9898) * .5 + Math.sin(Math.floor(u) * 78.233) * .5;
    const g = 70 + over * 135 + slub * 22, i = (y * n + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = g; im.data[i + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
}
function twist(ctx, n) { // the ply of a cotton thread
  ctx.fillStyle = '#777'; ctx.fillRect(0, 0, n, n); ctx.lineWidth = n / 9;
  for (let i = -n; i < n * 2; i += n / 4) { ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + n * .5, n); ctx.stroke(); ctx.strokeStyle = '#222'; ctx.beginPath(); ctx.moveTo(i + n / 8, 0); ctx.lineTo(i + n / 8 + n * .5, n); ctx.stroke(); }
}
let weaveMap, twistMap;

/** The muslin weave as a bump map for other surfaces; `n` repeats for each unit. */
export function weaveBump(n) { weaveMap ??= canvasTexture(512, weave, 1); const t = weaveMap.clone(); t.repeat.set(n, n); t.needsUpdate = true; return t; }

/* ---------- cloth ---------- */
export function makeCloth(w, h, color, { seg = 90, density = 1.6 } = {}) {
  weaveMap ??= canvasTexture(512, weave, 1);
  const bump = weaveMap.clone(); bump.repeat.set(w * density / 4, h * density / 4); bump.needsUpdate = true;
  const u = { uFold: { value: 0 }, uW: { value: w } };
  const mat = new THREE.MeshStandardMaterial({ color, roughness: .92, metalness: 0, bumpMap: bump, bumpScale: 1.1, side: THREE.DoubleSide });
  const patch = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uFold,uW; ${WAVES}
      vec3 drape(vec2 p){
        float f=uFold, k=p.x/uW*6.2831*5.;
        vec3 q=vec3(p.x*(1.-.62*f), p.y+f*.5*sin(p.x*.5), waves(p));
        q.z+=f*(1.15*sin(k)+.35*sin(k*2.3+p.y*.4))*(.75+.25*sin(p.y*.7+k*.3));
        return q;}`)
      .replace('#include <beginnormal_vertex>', `vec3 dp=drape(position.xy);
        vec3 objectNormal=normalize(cross(drape(position.xy+vec2(.03,0.))-dp,drape(position.xy+vec2(0.,.03))-dp));`)
      .replace('#include <begin_vertex>', 'vec3 transformed=dp;');
  };
  mat.onBeforeCompile = patch;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, seg, Math.round(seg * h / w)), mat);
  mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.u = u;
  return mesh;
}

/* ---------- drawing chikankari ---------- */
export function pattern() {
  const st = [], dots = []; // stitches {x,y,a,l,r,c} in sewing order; dots = printed guide lines
  const line = (pts) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < d; k += .055) dots.push(a[0] + (b[0] - a[0]) * k / d, a[1] + (b[1] - a[1]) * k / d); } };
  const S = (x, y, a, l, r, c = 0) => st.push({ x, y, a, l, r, c });
  const P = {
    st, dots,
    petal(x, y, ang, L, W, { gap = .085, c = 0, r = .036, vein = true } = {}) {
      const ca = Math.cos(ang), sa = Math.sin(ang), at = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v];
      const half = t => W * Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .75);
      const rim = []; for (let i = 0; i <= 20; i++) rim.push(at(L * i / 20, half(i / 20))); for (let i = 20; i >= 0; i--) rim.push(at(L * i / 20, -half(i / 20))); line(rim);
      const n = Math.max(5, Math.round(L / gap));
      for (let i = 1; i < n; i++) { // satin stitch, slanted to the vein from both sides
        const t = i / n, w = half(t); if (w < .03) continue;
        for (const s of [1, -1]) { const lean = .38 * w, p = at(L * t + lean * .5, s * w * .52); S(p[0], p[1], ang + s * Math.atan2(w, -lean) , Math.hypot(w, lean) * 1.02, r, c); }
      }
      if (vein) P.run([at(L * .04, 0), at(L * .9, 0)], .13, r * .8, c);
    },
    run(pts, len = .16, r = .03, c = 0) { // stem stitch along a line
      line(pts); let carry = 0;
      for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), an = Math.atan2(dy, dx); let k = carry; for (; k < d; k += len * .8) S(a[0] + dx * k / d, a[1] + dy * k / d, an + .16, len, r, c); carry = k - d; }
    },
    knot(x, y, r = .06, c = 0) { S(x, y, 0, r * 2, r, c); },
    flower(x, y, R, n = 8, rot = 0, c = 0) {
      for (let i = 0; i < n; i++) P.petal(x + Math.cos(rot + i / n * 6.2832) * R * .24, y + Math.sin(rot + i / n * 6.2832) * R * .24, rot + i / n * 6.2832, R * .78, R * 1.55 / n, { c });
      const m = Math.round(R * 9); for (let i = 0; i < m; i++) P.knot(x + Math.cos(i / m * 6.2832) * R * .17, y + Math.sin(i / m * 6.2832) * R * .17, .05 + R * .012, c); P.knot(x, y, .075, c);
    },
    vine(pts, { leaf = .7, every = 3, c = 0 } = {}) {
      const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0))), n = Math.round(cv.getLength() * 5), q = cv.getSpacedPoints(n).map(p => [p.x, p.y]);
      P.run(q, .17, .034, c);
      for (let i = every, s = 1; i < n - 1; i += every, s = -s) { const a = Math.atan2(q[i + 1][1] - q[i][1], q[i + 1][0] - q[i][0]) + s * .85; P.petal(q[i][0], q[i][1], a, leaf, leaf * .24, { c }); if (i % (every * 2) === 0) P.knot(q[i][0] - Math.cos(a) * .3, q[i][1] - Math.sin(a) * .3, .055, c); }
    },
  };
  return P;
}

/* ---------- stitches as instances ---------- */
let threadGeo;
function thread() {
  if (threadGeo) return threadGeo;
  const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * 2 - 1; pts.push(new THREE.Vector2(Math.max(.02, Math.pow(1 - Math.pow(Math.abs(t), 3.2), .55)), t * .5)); }
  threadGeo = new THREE.LatheGeometry(pts, 7); threadGeo.rotateZ(-Math.PI / 2);
  return threadGeo;
}
// a simpler thread for stitches that are only ever seen from far away
function lightThread() { const g = new THREE.LatheGeometry([[.02, -.5], [.8, -.32], [1, 0], [.8, .32], [.02, .5]].map(p => new THREE.Vector2(...p)), 5); g.rotateZ(-Math.PI / 2); return g; }
const GROW = 'attribute float aOrder; uniform float uGrow;';
const GROWN = '#include <begin_vertex>\n transformed*=smoothstep(aOrder,aOrder+.012,uGrow*1.012);';
export function makeStitches(P, colors, { z = 0, sheen = .5, light = false, flat = false } = {}) {
  twistMap ??= canvasTexture(64, twist, 1);
  const n = P.st.length, geo = light ? lightThread() : thread().clone(), u = { uGrow: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ roughness: sheen, metalness: 0, bumpMap: twistMap, bumpScale: 2.2 });
  const patch = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GROW).replace('#include <begin_vertex>', GROWN); };
  mat.onBeforeCompile = patch;
  const mesh = new THREE.InstancedMesh(geo, mat, n), order = new Float32Array(n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), Z = new THREE.Vector3(0, 0, 1);
  const cs = colors.map(c => new THREE.Color(c));
  P.st.forEach((s, i) => {
    q.setFromAxisAngle(Z, s.a); m.compose(new THREE.Vector3(s.x, s.y, (flat ? 0 : waves(s.x, s.y)) + s.r * .55 + z), q, new THREE.Vector3(s.l, s.r * 1.15, s.r)); mesh.setMatrixAt(i, m);
    const v = 1 + (Math.sin(i * 91.7) * .5) * .07; mesh.setColorAt(i, col.copy(cs[s.c % cs.length]).multiplyScalar(v)); order[i] = i / n;
  });
  geo.setAttribute('aOrder', new THREE.InstancedBufferAttribute(order, 1));
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = patch; mesh.customDepthMaterial = dm;
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.u = u; mesh.userData.path = P.st;
  return mesh;
}

/* ---------- printed guide lines ---------- */
export function makeGuide(P, color) {
  const n = P.dots.length / 2, pos = new Float32Array(n * 3), ord = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = P.dots[i * 2], y = P.dots[i * 2 + 1]; pos.set([x, y, waves(x, y) + .012], i * 3); ord[i] = i / n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aOrder', new THREE.BufferAttribute(ord, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uGrow: { value: 0 }, uFade: { value: 1 }, uC: { value: new THREE.Color(color).convertLinearToSRGB() }, uPx: { value: 1 } },
    vertexShader: 'attribute float aOrder;uniform float uGrow,uPx;varying float v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;v=step(aOrder,uGrow);gl_PointSize=v*max(1.5,uPx*.042/-p.z);}',
    fragmentShader: 'uniform vec3 uC;uniform float uFade;varying float v;void main(){float d=length(gl_PointCoord-.5);if(d>.5||v<.5)discard;gl_FragColor=vec4(uC,uFade*.85*smoothstep(.5,.35,d));}',
  });
  const p = new THREE.Points(g, mat); p.frustumCulled = false; p.userData.u = mat.uniforms;
  return p;
}
