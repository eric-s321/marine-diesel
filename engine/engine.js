// The 3D engine: loads parts.json, moves the parts, draws them. Lengths are millimetres, x runs front to back, y is up.
// ui.js drives it through the object that makeEngine() resolves to.
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), DEG = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, u) => a + (b - a) * u;
const ramp = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const linear = h => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3(...[n >> 16, n >> 8 & 255, n & 255].map(c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); };

// ---------------------------------------------------------------- shaders: soft studio light, see-through shells, moving bands
const VERT = `
varying vec3 vP, vN;
#ifdef FLOW
attribute float s; varying float vS;
#endif
#ifdef TONE
attribute vec3 tone; varying vec3 vC;
#endif
invariant gl_Position;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.); mat3 m = mat3(modelMatrix);
  vP = w.xyz; vN = cross(m[1], m[2]) * normal.x + cross(m[2], m[0]) * normal.y + cross(m[0], m[1]) * normal.z;
  #ifdef FLOW
  vS = s;
  #endif
  #ifdef TONE
  vC = tone;
  #endif
  gl_Position = projectionMatrix * (viewMatrix * w);
}`;
const FRAG = `
precision highp float; precision highp sampler3D;
varying vec3 vP, vN;
#ifdef FLOW
varying float vS; uniform float uPer, uPh, uLow, uStill; uniform vec2 uGap, uHeat, uSpan;
#endif
#ifdef TONE
varying vec3 vC;
#endif
uniform vec3 uR, uU, uF, uK, uCol, uTint, uGhostCol, uLo, uSize;
uniform float uMet, uRo, uEm, uG, uFace, uEdge, uRim, uA, uDim, uT, uShade, uHot;
uniform sampler3D uVol;
float occ(vec3 p, int l) { return max(0., texture(uVol, (p - uLo) / uSize)[l] - .09); }
vec3 enc(vec3 x) { x = clamp(x / (1. + .18 * x) * 1.06, 0., 1.); return mix(12.92 * x, 1.055 * pow(x, vec3(1. / 2.4)) - .055, step(.0031308, x)); }
vec3 lit(vec3 al, float em, float met, float ro, vec3 N, vec3 V, float sh, float ao) {
  float nv = max(dot(N, V), .02), cx = dot(N, uR), cy = dot(N, uU), cz = -dot(N, uF), nl = dot(N, uK), k = max(nl, 0.) * sh * 2.3;
  float fi = max((cx * .8 - cy * .05 + cz * .6) * .6 + .4, 0.); fi *= fi * .68;
  float ri = max(-cz * .55 + cy * .45 + abs(cx) * .7, 0.); ri *= ri * .68;
  float he = N.y * .5 + .5; vec3 amb = vec3(.62 + .38 * he, .60 + .42 * he, .62 + .52 * he) * .64 * ao;
  vec3 R = 2. * nv * N - V; float rx = dot(R, uR), ry = dot(R, uU), rz = -dot(R, uF), w = .05 + .95 * ro * ro + .12 * ro, hor = .5 + .5 * ry;
  float e = .10 + .42 * hor * hor + .10 * smoothstep(-.08 - w, .08 + w, ry), d = -.5 * rx + .66 * ry + .56 * rz;
  if (d > .05) { float u = (.75 * rx + .66 * rz) / d, v = (.42 * rx + .75 * ry - .5 * rz) / d; e += (1. - smoothstep(.42 - w, .42 + w, abs(u - .02))) * (1. - smoothstep(.3 - w, .3 + w, abs(v - .05))) * 2.6 / (1. + 7.2 * w); }
  d = .86 * rx + .22 * ry + .46 * rz;
  if (d > .05) { float u = (-.47 * rx + .88 * rz) / d, v = (ry - .22 * d) / d; e += (1. - smoothstep(.12 - w * .6, .12 + w * .8, abs(u))) * (1. - smoothstep(.75 - w, .75 + w, abs(v))) * 1.5 / (1. + 7.2 * w); }
  float fr = 1. - nv, f5 = fr * fr * fr * fr * fr * (1. - ro) * (1. - ro * .5), nh = max(dot(N, normalize(uK + V)), 0.), a2 = ro * ro * ro * ro + .002, dd = nh * nh * (a2 - 1.) + 1.;
  float sk = min(3., step(0., nl) * sh * 2.3 * a2 / (3.1416 * dd * dd) * .22), aos = .35 + .65 * ao;
  vec3 F0 = mix(vec3(.04), al, met), F = F0 + (1. - F0) * f5;
  vec3 dif = al * (1. - met * .93) * (k * vec3(1., .965, .9) + fi * aos * vec3(.86, .95, 1.12) + amb + ri * .5);
  vec3 sp = F * (e * (.45 + .55 * aos) * (.55 + .45 * sh) * 1.15) + F * sk + ri * F * .6;
  return (dif + sp) * (1. - clamp(em, 0., 1.)) + al * em * 1.25;
}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N;
  float nv = clamp(dot(N, V), 0., 1.), em = mix(uEm, .32, uT), met = uMet * (1. - uT), ro = mix(uRo, .42, uT), a = uA; vec3 al = mix(uCol, uTint, uT);
  #ifdef FLOW
  float u = fract(vS / uPer - uPh), g = mix(uLow, 1., smoothstep(0., .1, u) * (1. - smoothstep(.5, .6, u))); al *= g; em *= g;
  al = mix(al, vec3(1., .17, .035) * g, mix(uHeat.x, uHeat.y, clamp((vS - uSpan.x) / max(1., uSpan.y - uSpan.x), 0., 1.)));
  if (vS > uGap.x && vS < uGap.y) { // an emptied stretch shows as a hollow outline, a standing one as dull
    if (uStill < .5) { if (nv > .42) discard; al *= .42; em *= .5; } else { al *= .3; em *= .45; }
  }
  #endif
  #ifdef TONE
  al = vC;
  #endif
  #ifdef HATCH
  float hq = fract((vP.y + vP.z) / 7.); al *= 1. - .3 * (smoothstep(.34, .42, hq) - smoothstep(.58, .66, hq));
  #endif
  al = mix(al, vec3(1., .13, .03), uHot * .85); em = max(em, uHot * .62);
  #ifdef VOL
  gl_FragColor = vec4(enc(al * (.72 + .28 * nv) * (1. + uEm)), a);
  #else
  float ao = 1., sh = 1.;
  if (uShade > .01) {
    ao = clamp(1. - 1.15 * occ(vP + N * 11., 0) - 1.15 * occ(vP + N * 26., 1) - 1.2 * occ(vP + N * 55., 2), .1, 1.);
    vec3 p = vP + N * 10.; float s = occ(p + uK * 14., 0) + occ(p + uK * 32., 0) + occ(p + uK * 58., 1) + .8 * occ(p + uK * 100., 1);
    sh = clamp(1. - 1.25 * s, 0., 1.); ao = mix(1., ao, uShade); sh = mix(1., sh, uShade);
  }
  vec3 c;
  if (uG > .002) {
    float e = pow(1. - nv, uRim), f = mix(1., uFace, uG), q = mix(1., uEdge, uG); a *= f + (q - f) * e;
    vec3 b = mix(al, uGhostCol, uG * (1. - uT)); b = mix(b, vec3(1., .13, .03), uHot * .9); a = min(1., a + uHot * .15); c = lit(b, em, met * (1. - uG), ro, N, V, sh, ao) * (1. - .65 * uG) + b * (.55 + 1.1 * e) * uG;
  } else c = lit(al, em, met, ro, N, V, sh, ao);
  gl_FragColor = vec4(enc(c * (1. - .7 * uDim)), a);
  #endif
}`;

async function makeEngine(canvas, progress) {
  // ---------------------------------------------------------------- load
  const res = await fetch('parts.json'); if (!res.ok) throw new Error('parts.json ' + res.status);
  const rd = res.body.getReader(), got = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; got.push(value); n += value.length; progress(n); }
  const rows = JSON.parse(await new Blob(got).text()), G = {};
  const bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  let grid, flows, inside;
  for (const r of rows) {
    if (r.id === '_grid') { grid = r; continue; } if (r.id === '_flows') { flows = r.paths; continue; } if (r.id === '_inset') { inside = r.paths; continue; }
    const q = new Uint16Array(bin(r.p)), o = new Int8Array(bin(r.n)), p = new Float32Array(r.nv * 3), m = new Float32Array(r.nv * 3), g = new THREE.BufferGeometry();
    for (let i = 0; i < r.nv; i++) {
      for (let k = 0; k < 3; k++) p[3 * i + k] = r.lo[k] + q[3 * i + k] / 65535 * r.size[k];
      let u = o[2 * i] / 127, v = o[2 * i + 1] / 127; const z = 1 - Math.abs(u) - Math.abs(v);
      if (z < 0) { const a = (1 - Math.abs(v)) * (u < 0 ? -1 : 1); v = (1 - Math.abs(u)) * (v < 0 ? -1 : 1); u = a; }
      const l = 1 / Math.hypot(u, v, z); m[3 * i] = u * l; m[3 * i + 1] = v * l; m[3 * i + 2] = z * l;
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin(r.i)), 1));
    if (r.s) { g.setAttribute('s', new THREE.BufferAttribute(Float32Array.from(new Uint16Array(bin(r.s)), x => x / 10), 1)); g.smax = r.smax; }
    G[r.id] = g;
  }
  // where solid metal is, blurred three ways: the shader looks this up for soft shadows in the corners
  function shadeGrid() {
    const [w, h, d] = grid.n, src = Float32Array.from(new Uint8Array(bin(grid.d)), x => x / 255), out = new Uint8Array(w * h * d * 4);
    [.9, 1.9, 4].forEach((sg, c) => {
      const R = Math.ceil(sg * 2.4), k = []; let t = 0; for (let i = -R; i <= R; i++) t += k[i + R] = Math.exp(-i * i / (2 * sg * sg));
      let a = src;
      for (const [st, len] of [[1, w], [w, h], [w * h, d]]) {
        const b = new Float32Array(a.length);
        for (let i = 0; i < a.length; i++) { const x = Math.floor(i / st) % len; let s = 0; for (let j = -R; j <= R; j++) { const y = x + j; if (y >= 0 && y < len) s += a[i + j * st] * k[j + R]; } b[i] = s / t; }
        a = b;
      }
      for (let i = 0; i < a.length; i++) { const x = i % w, y = Math.floor(i / w) % h, z = Math.floor(i / (w * h)); out[4 * i + c] = x && y && z && x < w - 1 && y < h - 1 && z < d - 1 ? a[i] * 255 : 0; }
    });
    const t = new THREE.DataTexture3D(out, w, h, d); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  }

  // ---------------------------------------------------------------- renderer, camera
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  if (!gl.capabilities.isWebGL2) throw new Error('needs WebGL 2');
  gl.setClearColor(0x0d0f13, 1); gl.outputEncoding = THREE.LinearEncoding; gl.sortObjects = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 10, 9000); scene.autoUpdate = false;
  const shared = { uR: { value: V3(1, 0, 0) }, uU: { value: V3(0, 1, 0) }, uF: { value: V3(0, 0, -1) }, uK: { value: V3(0, 1, 0) }, uVol: { value: shadeGrid() }, uShade: { value: 1 },
    uLo: { value: V3(...grid.lo) }, uSize: { value: V3(...grid.n).multiplyScalar(grid.h) } };
  const preMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'void main(){gl_FragColor=vec4(0.);}', colorWrite: false, transparent: true });
  const MAT = { steel: ['#c4c9d0', 1, .3], dark: ['#7d858f', 1, .42], bright: ['#dde1e6', 1, .22], alu: ['#cfd4da', 1, .4], brass: ['#d6a94e', 1, .34], bronze: ['#b9793f', 1, .38], rub: ['#2b3037', 0, .65], paint: ['#566c7a', 0, .45], paintD: ['#3d4c57', 0, .5],
    cast: ['#79858f', 0, .6], white: ['#e8e6df', 0, .5], black: ['#30353b', 0, .45], red: ['#b8452f', 0, .45], yellow: ['#e2b33c', 0, .45], blue: ['#2e4a6e', 0, .45] };
  const objs = [], pick = [];
  function add(geoId, o) {
    const g = typeof geoId === 'string' ? G[geoId] : geoId, [col, met, ro] = MAT[o.mat] || [o.mat || '#ffffff', 0, .5], line = o.line || (STOPS[o.stop] || {}).line?.[0], c = LINES[line]?.col || '#ffe27a';
    const u = { ...shared, uCol: { value: linear(o.col || col) }, uMet: { value: met }, uRo: { value: ro }, uEm: { value: o.em || 0 }, uTint: { value: linear(c).multiplyScalar(.8) }, uT: { value: 0 }, uHot: { value: 0 }, uG: { value: 0 }, uA: { value: o.a ?? 1 }, uDim: { value: 0 },
      uGhostCol: { value: linear(o.cls === 'core' ? '#c3ccd6' : o.cls === 'hull' ? '#8fb6cf' : '#a3c0d2') }, uFace: { value: o.cls === 'core' ? .10 : .045 }, uEdge: { value: o.cls === 'core' ? .55 : o.cls === 'hull' ? .55 : .70 }, uRim: { value: o.cls === 'core' ? 1.7 : 1.9 } };
    const defines = {}; if (o.flow) { defines.FLOW = 1; u.uPer = { value: o.per }; u.uPh = { value: 0 }; u.uLow = { value: o.low ?? .34 }; u.uStill = { value: 0 }; u.uGap = { value: new THREE.Vector2(1e9, -1e9) }; u.uHeat = { value: new THREE.Vector2(0, 0) }; u.uSpan = { value: new THREE.Vector2(...(o.span || [0, 1])) }; } if (o.vol) defines.VOL = 1;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, defines, vertexShader: VERT, fragmentShader: FRAG })); m.matrixAutoUpdate = false; m.frustumCulled = false;
    const pre = new THREE.Mesh(g, preMat); pre.matrixAutoUpdate = false; pre.frustumCulled = false; pre.visible = false;
    const ord = { core: 10, flow: 5, gas: 13, shell: 20, boat: 20, hull: 40 }[o.cls] + (o.vol ? 3 : 0); pre.renderOrder = ord; m.renderOrder = ord + 1; scene.add(m, pre);
    const it = { ...o, id: typeof geoId === 'string' ? geoId : '', fa: 1, line, u, m, pre, base: new THREE.Matrix4(), g: 0, t: 0, d: 0, a: o.cls === 'boat' || o.cls === 'hull' || o.out || o.stop === 'opump' || (o.flow && o.line === 'oil') ? 0 : o.a ?? 1, a0: o.a ?? 1, ex: o.ex || [0, 0, 0], eo: o.eo ?? .3 }; if (o.at) it.base.makeTranslation(...o.at); m.userData = it; objs.push(it); if (!o.nopick) pick.push(m); return it;
  }

  // ---------------------------------------------------------------- the parts. ex: where it goes when taken apart, eo: when it leaves (0 first)
  const { x: XC } = { x: [-88, 0, 88] }, RC = 41, LR = 132, FIRE = [0, 480, 240], CY = 97.98, CZ = -63.95, PY = 58.5, PZ = 101.32, AY = 150, AZ = -206;
  const DOWN = [0, -345, 0], shell = (id, mat, stop, ex, eo, more) => add(id, { cls: 'shell', mat, stop, ex, eo, ...more });
  shell('block', 'paint', 'block', [0, 0, 0], .5, { big: 1 }); shell('sump', 'paintD', 'sump', [0, -500, 0], .34, { big: 1 }); shell('head', 'paint', 'head', [0, 190, 0], .42, { big: 1 });
  shell('cover', 'paintD', 'head', [0, 330, 0], .16, { big: 1 }); shell('cap', 'black', 'ocap', [0, 400, 0], .1);
  shell('tcover', 'paint', 'gears', [-250, 0, 0], .3, { big: 1 }); shell('bell', 'paint', 'fly', [190, 0, 0], .3, { big: 1 }); shell('gbox', 'paintD', 'gbox', [470, -40, 0], .16); 
  shell('wpump', 'alu', 'wpump', [-210, 130, 0], .22); shell('thst', 'alu', 'thst', [-60, 300, 60], .2); shell('rwp', 'bronze', 'rwp', [-330, -40, 60], .16);
  shell('ipump', 'alu', 'ipump', [-60, -60, 250], .3); shell('delv', 'steel', 'ipump', [-60, -60, 250], .3); 
  const lever = shell('lever', 'red', 'gov', [-40, -60, 290], .28);
  shell('inj', 'steel', 'inj', [0, 380, 90], .24); shell('ret_line', 'steel', 'inj', [40, 440, 120], .12, { line: 'fuel' });
  shell('ff', 'white', 'ff', [110, 20, 250], .14); shell('lift', 'alu', 'lift', [90, -110, 260], .2); shell('of', 'yellow', 'of', [30, -130, 230], .2); shell('dip', 'red', 'dip', [160, 60, 120], .06);
  shell('intake', 'alu', 'intake', [30, 130, 250], .16); shell('airf', 'black', 'airf', [140, 130, 250], .04);
  shell('exman', 'cast', 'exman', [0, 90, -230], .22); shell('hx', 'alu', 'hx', [0, 210, -300], .1); shell('pcap', 'brass', 'pcap', [0, 290, -300], .04); shell('elbow', 'cast', 'elbow', [200, 90, -260], .06);
  for (const [id, a, b, col] of [['bore', 0, 22, '#0c0e11'], ['carbon', 7, 24, '#4a3524']]) { const g = new THREE.RingGeometry(a, b, 36, 1); g.rotateY(-Math.PI / 2); shell(g, col, 'elbow', [200, 90, -260], .06, { at: [id === 'bore' ? 117.4 : 116.8, 244, -122], nopick: 1 }).id = id; } // the elbow's exhaust hole, and what chokes it
  shell('alt', 'dark', 'alt', [-200, 20, -200], .1); shell('starter', 'black', 'start', [40, -80, -230], .1); [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([x, z], i) => { shell('brk' + i, 'paintD', 'feet', [x * 90, -90, z * 190], .1); shell('feet' + i, 'rub', 'feet', [x * 90, -170, z * 190], .04); });
  // moving parts
  const core = (id, mat, stop, pose, ex, eo, more) => add(id, { cls: 'core', mat, stop, pose, ex, eo, ...more });
  const rx = (m, a, x, y, z) => m.makeRotationX(a * DEG).setPosition(x, y, z), about = (m, a, y, z) => { m.makeRotationX(a * DEG); const c = Math.cos(a * DEG), s = Math.sin(a * DEG); return m.setPosition(0, y - c * y + s * z, z - s * y - c * z); };
  const pist = a => RC * Math.cos(a) + Math.sqrt(LR * LR - (RC * Math.sin(a)) ** 2), lift = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return Math.max(0, 14 * Math.cos(a * DEG) - 8); };
  core('crank', 'steel', 'crank', (m, t) => rx(m, t, 0, 0, 0), DOWN, .5); core('flywheel', 'dark', 'fly', (m, t) => rx(m, t, 0, 0, 0), [70, -345, 0], .5);
  core('cam', 'brass', 'cam', (m, t) => rx(m, -t / 2, 0, CY, CZ), DOWN, .5); core('rshaft', 'steel', 'valve', m => m.makeTranslation(0, 300, -34), [0, 190, 0], .42);
  const gearP = { ph: [56.87, 240.3315, 338.4881] };
  core('gcrank', 'steel', 'gears', (m, t) => rx(m, t + gearP.ph[0], -150, 0, 0), DOWN, .5); core('gcam', 'brass', 'gears', (m, t) => rx(m, -t / 2 + gearP.ph[1], -150, CY, CZ), DOWN, .5); core('gcam', 'steel', 'gears', (m, t) => rx(m, -t / 2 + gearP.ph[2], -150, PY, PZ), DOWN, .5);
  core('mains', 'bronze', 'brg', null, DOWN, .5);
  const oilPump = add('opump', { cls: 'core', mat: 'yellow', stop: 'opump', ex: DOWN, eo: .5 });
  XC.forEach((x, k) => {
    const up = f => (m, t) => { const a = (t - FIRE[k]) * DEG; f(m, a, pist(a)); };
    for (const [id, mat] of [['piston', 'alu'], ['rings', 'dark'], ['pin', 'bright']]) core(id, mat, 'piston', up((m, a, y) => m.makeTranslation(x, y, 0)), DOWN, .5);
    core('rod', 'steel', 'piston', up((m, a, y) => { const pz = RC * Math.sin(a), py = RC * Math.cos(a); rx(m, Math.atan2(-pz, y - py) / DEG, x, py, pz); }), DOWN, .5);
    for (const [dx, c, id] of [[-17, 465, 'valI'], [17, 255, 'valE']]) {
      const v = f => (m, t) => { const l = lift((FIRE[k] + c - t) / 2), r = Math.asin(l / 32); f(m, l, r, 36 * Math.sin(r)); }, H = [0, 190, 0];
      core(id, 'steel', 'valve', v((m, l, r, d) => m.makeTranslation(x + dx, 216 - d, 2)), H, .42); core('ret', 'dark', 'valve', v((m, l, r, d) => m.makeTranslation(x + dx, 298 - d, 2)), H, .42);
      core('spring', 'bright', 'valve', v((m, l, r, d) => m.makeScale(1, (34 - d) / 40, 1).setPosition(x + dx, 262, 2)), H, .42); core('push', 'steel', 'cam', v((m, l) => m.makeTranslation(x + dx, CY + 43 + l, CZ)), [0, 62, 0], .46);
      core('rocker', 'dark', 'valve', v((m, l, r) => rx(m, r / DEG, x + dx, 300, -34)), H, .42);
    }
  });
  const BX = [-430, 0, 0]; let beltTurn = 0;            // pulleys and belt, slowed and stopped separately when the belt breaks
  core('pul', 'dark', 'belt', (m, t) => rx(m, t, 0, 0, 0), BX, .02); core('pulw', 'dark', 'wpump', m => about(m, beltTurn * 50 / 36, 212, 0), BX, .02); core('pula', 'dark', 'alt', m => about(m, beltTurn * 50 / 28, AY, AZ), BX, .02);
  const belt = core('belt', 'rub', 'belt', null, BX, .02, { flow: 1, per: G.belt.smax / 26, low: .5 });
  core('flange', 'steel', 'gbox', (m, t) => about(m, t / 2, -44, 0), [530, -40, 0], .12, { cls: 'core' });
  // the rest of the boat's side of each system
  const boat = (id, mat, stop, at, more) => add(id, { cls: 'boat', mat, stop, at, ...more }), POS = { tank: [620, 170, 430], pf: [330, 150, 330], seacock: [-560, -190, 300], strain: [-420, 60, 250], muff: [420, -130, -190], bat: [-120, -40, -520] };
  boat('tank', '#cfd8dd', 'tank', POS.tank, { vol: 1, a: .2 }); boat('tcap', 'black', 'tank', POS.tank); boat('tankfuel', '#ff5d7d', 'tank', POS.tank, { em: .35 });
  boat('pf_head', 'alu', 'pf', POS.pf); boat('pf_body', 'white', 'pf', POS.pf); boat('pf_bowl', '#ff5d7d', 'pf', POS.pf, { vol: 1, a: .55 }); boat('pf_drain', 'black', 'pf', POS.pf);
  boat('sc_body', 'bronze', 'seacock', POS.seacock); boat('sc_handle', 'bronze', 'seacock', POS.seacock); boat('strain_t', '#9fc6e8', 'strain', POS.strain, { vol: 1, a: .28 }); boat('strain_c', 'black', 'strain', POS.strain); boat('basket', 'bright', 'strain', POS.strain);
  boat('muff', 'black', 'muff', POS.muff); boat('bat', 'blue', 'bat', POS.bat); boat('shaft', 'bright', 'prop'); boat('prop', 'bronze', 'prop', null, { pose: (m, t) => rx(m, t / 2, 900, -44, 0) });
  for (const k of ['hull', 'cab', 'keel', 'rud', 'mast']) add('h_' + k, { cls: 'hull', at: [0, 120, 0], nopick: 1, col: '#8fb6cf' }); add('h_wl', { cls: 'hull', at: [0, 120, 0], nopick: 1, col: '#3f9bff', em: .9, wl: 1 });
  // the gas in each cylinder, and the spray
  const gas = XC.map(x => add('unit', { cls: 'gas', stop: 'cyl', vol: 1, a: .3, nopick: 1, x })), spray = XC.map(x => add('spray', { cls: 'gas', stop: 'cyl', vol: 1, a: .8, nopick: 1, col: '#ff7d97', em: .5, at: [x, 214, 10] }));
  const pool = add('pool', { cls: 'gas', stop: 'sump', line: 'oil', vol: 1, a: 0, nopick: 1, col: '#ffb52e' }), joint = add('joint', { cls: 'gas', stop: 'pf', a: 0, nopick: 1, col: '#ff5a45', em: .45, at: [262, 222, 330] });
  const bubbles = Array.from({ length: 16 }, () => add('drop', { cls: 'gas', stop: 'ff', line: 'fuel', a: 0, nopick: 1, col: '#eaf4ff', em: .6 }));
  const hexes = Object.fromEntries(Object.entries({ hot: '#ffd27a', out: '#8a4a30', exh: '#c9a98f', air: '#9fd8ff', sq: '#ff8a3c' }).map(([k, c]) => [k, linear(c)]));

  // ---------------------------------------------------------------- the five streams, as tubes that carry distance along the pipe
  const FCOL = { air: '#9fd8ff', exh: '#c9a98f', fuel: '#ff5d7d', oil: '#ffb52e', cool: '#4fe08a', sea: '#3f9bff' }, PER = { air: 70, exh: 70, fuel: 44, oil: 36, cool: 56, sea: 60 };
  function tube(p, r, s0) {
    const P = p.map(q => V3(...q)), N = P.length, K = 12, pos = [], nor = [], s = [], ix = []; let u = null, d = s0;
    for (let i = 0; i < N; i++) {
      const t = P[Math.min(i + 1, N - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(); if (i) d += P[i].distanceTo(P[i - 1]);
      if (!u) u = V3(0, 1, 0).cross(t).lengthSq() > .19 ? V3(0, 1, 0).cross(t).normalize() : V3(1, 0, 0).cross(t).normalize(); u.addScaledVector(t, -u.dot(t)).normalize(); const w = t.clone().cross(u);
      for (let k = 0; k < K; k++) { const a = k / K * 2 * Math.PI, q = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); nor.push(q.x, q.y, q.z); pos.push(P[i].x + q.x * r, P[i].y + q.y * r, P[i].z + q.z * r); s.push(d); if (i) { const b = (i - 1) * K, c = (k + 1) % K; ix.push(b + k, b + c, b + K + c, b + k, b + K + c, b + K + k); } }
    }
    for (const [i, sg] of [[0, -1], [N - 1, 1]]) { const o = pos.length / 3, t = P[i ? N - 1 : 1].clone().sub(P[i ? N - 2 : 0]).normalize().multiplyScalar(sg), b = i * K; pos.push(P[i].x, P[i].y, P[i].z); nor.push(t.x, t.y, t.z); s.push(i ? d : s0); for (let k = 0; k < K; k++) { pos.push(...pos.slice(3 * (b + k), 3 * (b + k) + 3)); nor.push(t.x, t.y, t.z); s.push(i ? d : s0); const c = (k + 1) % K; sg > 0 ? ix.push(o, o + 1 + k, o + 1 + c) : ix.push(o, o + 1 + c, o + 1 + k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1)); g.setIndex(ix); return [g, d];
  }
  const off = {}, flow = {}, OUT = new Set(['fuel.tank_pf', 'fuel.pf_lift', 'fuel.leak', 'sea.sc_st', 'sea.st_rw', 'exh.hose', 'exh.out']);
  for (const [id, f] of Object.entries(flows)) {
    const [st, k] = id.split('.'), off0 = off[st] || 0, [g, e] = tube(f.p, f.r, off0); if (!/^([rem]\d|hp\d|leak|jack2|cam)$/.test(k)) off[st] = e;
    flow[id] = add(g, { cls: 'flow', flow: 1, per: PER[st], span: [off0, e], col: k === 'hose' || k === 'out' ? '#8fa6b8' : FCOL[st], em: .95, line: st === 'exh' ? 'air' : st, key: id, out: OUT.has(id), run: 1 });
  }

  const sp = (k, u = 1) => lerp(...flow[k].span, u), AT = { // distance along each line at its stops, in map order
    sea: [0, sp('sea.sc_st'), sp('sea.st_rw'), sp('sea.rw_hx'), sp('sea.hx_el')], fuel: [0, sp('fuel.tank_pf'), sp('fuel.pf_lift'), sp('fuel.lift_ff'), sp('fuel.ff_pump'), sp('fuel.hp0')],
    oil: [0, sp('oil.pick'), sp('oil.p_f'), sp('oil.f_g'), sp('oil.gal') + 40, sp('oil.rock') + 200], cool: [0, sp('cool.jack'), sp('cool.up', .5), sp('cool.up'), sp('cool.th_hx'), sp('cool.back')] };
  const along = (l, u) => { const a = AT[l], i = Math.floor(u); return u < 0 ? -1e6 : i >= a.length - 1 ? (u > a.length - 1 ? 1e6 : a[a.length - 1]) : lerp(a[i], a[i + 1], u - i); };
  const bubPts = ['fuel.pf_lift', 'fuel.lift_ff', 'fuel.ff_pump'].flatMap(k => flows[k].p.map(p => V3(...p))), bubLen = [0]; for (let i = 1; i < bubPts.length; i++) bubLen[i] = bubLen[i - 1] + bubPts[i].distanceTo(bubPts[i - 1]);
  const bubFF = bubLen[flows['fuel.pf_lift'].p.length + flows['fuel.lift_ff'].p.length - 1], bubEnd = bubLen[bubLen.length - 1]; let bubPh = 0;
  const onLine = (s, out) => { let i = 1; while (i < bubLen.length - 1 && bubLen[i] < s) i++; return out.copy(bubPts[i - 1]).lerp(bubPts[i], clamp((s - bubLen[i - 1]) / Math.max(1e-3, bubLen[i] - bubLen[i - 1]))); };

  // ---------------------------------------------------------------- state the page sets
  const E = { th: 20, see: 0, apart: 0, throttle: 0, on: { air: 1, fuel: 1, oil: 1, cool: 1, sea: 1 }, focus: null, hover: null, outs: new Set(), dead: new Set(), beltOn: 1, bad: null, gaps: {}, still: {}, live: 1, heat: { cool: 0, out: 0, metal: 0, bearing: 0 }, leak: 0, raw: 0, bubSpeed: 0, inset: null, sim: {},
    fx: { handle: 0, belt: 1, alt: 0, pf: 0, dirt: 0, th: 0, el: 0, soot: 0, pool: 1, joint: 0, bubbles: 0, bleed: 0, torn: 0 }, beltNew: 0, view: { az: -38, el: 17, r: 330, x: 6, y: 114, z: -44 }, objs, flow, cam, gl };
  const C = { ...E.view, w: 300 }; let fly = null, W = 1, H = 1, size = 1; E.C = C;
  E.go = (v, dur = 1.05) => { const to = { ...C, w: (v.r || C.r) * .9, ...v }; to.az = C.az + ((to.az - C.az + 540) % 360 - 180); fly = { a: { ...C }, b: to, t: 0, d: dur }; };
  E.nudge = f => { fly = null; const r = C.r; f(C); C.w *= C.r / r; C.el = clamp(C.el, -80, 88); C.r = clamp(C.r, 80, 5200); };
  E.resize = (w, h, dpr) => { W = w; H = h; size = dpr; gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; };
  const dist = () => { const v = 13 * DEG, hv = Math.atan(Math.tan(v) * W / H); return (1 + 1.25 * ramp(0, .62, E.apart)) * Math.max(C.r / Math.tan(v), C.w / Math.tan(hv)); };
  E.project = p => { const v = V3(...p).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z]; };
  E.partShift = o => { const e = ramp(o.eo * .9, o.eo * .9 + .5, E.apart); return o.ex.map(x => x * e); };
  E.anchor = id => { const s = STOPS[id], o = objs.find(o => o.stop === id && (o.cls === 'shell' || o.cls === 'core' || o.cls === 'boat')), d = o ? E.partShift(o) : [0, 0, 0], m = o && FX[o.id]?.m; if (m) { m(M5.identity(), E.fx); for (let i = 0; i < 3; i++) d[i] += M5.elements[12 + i]; } return s.at.map((x, i) => x + d[i]); };

  E.blow = dt => { bubPh = (bubPh + dt * E.bubSpeed * .16) % 1; }; // bubbles creep along the fuel line
  E.turn = deg => { // the crank turns, and everything geared or belted to it follows
    E.th += deg; if (E.beltOn) beltTurn += deg;
    for (const f of Object.values(flow)) f.u.uPh.value = (f.u.uPh.value + deg / 360 * 1.9 * f.run) % 1000; belt.u.uPh.value = (beltTurn * DEG * 48 / belt.per) % 1000;
  };
  let moving = true;
  const near = (o, k, to, q) => { const d = to - o[k]; if (Math.abs(d) < .002) { o[k] = to; return; } o[k] += d * q; moving = true; };
  E.step = dt => {
    moving = false;
    if (fly) { fly.t += dt / fly.d; const u = ramp(0, 1, fly.t); for (const k in fly.b) C[k] = lerp(fly.a[k], fly.b[k], u); if (fly.t >= 1) fly = null; moving = true; }
    const q = 1 - Math.exp(-dt * 9), ap = E.apart, solid = ramp(0, .12, ap), sg = ramp(0, .5, E.see) * (1 - solid), cg = ramp(.5, 1, E.see) * (1 - solid), F = E.focus, wide = ramp(430, 560, C.r) * (1 - solid), hull = ramp(1000, 1700, C.r) * (1 - solid);
    for (const o of objs) {
      const inF = F && F.stops.has(o.stop), hov = E.hover && E.hover === o.stop; let g = 0, t = 0, d = 0, a = o.a0;
      if (o.cls === 'shell') { g = sg; if (F) { if (inF) { t = 1; g = STOPS[o.stop].shellish || o.big ? sg * .72 : 0; } else if (F.also.has(o.stop) && !o.big) { g *= .45; d = .4; } else d = .75; } }
      else if (o.cls === 'core') { g = cg; if (F) { if (inF) t = F.line ? .55 : .85; else if (F.also.has(o.stop)) d = .35; else { g = Math.max(cg, sg * .93); d = .75; } } if (o === oilPump) a = Math.max(ramp(.05, .35, E.see), ramp(0, .1, ap)); if (o === belt) { const d = 1 - E.fx.belt; o.base.makeTranslation(E.beltNew ? -170 * d : 0, E.beltNew ? 0 : -420 * d * d, 0); a = E.beltNew ? ramp(0, .35, E.fx.belt) : 1 - ramp(.4, .95, d); } }
      else if (o.cls === 'boat') { const show = Math.max(wide, E.outs.has(o.line) && (o.line !== 'power' || !F || F.line || F.stops.has(o.stop) || (o.stop === 'prop' && F.stops.has('gbox'))) ? 1 - solid : 0); a = o.a0 * show * (o.line in E.on ? E.on[o.line] : 1); if (F && !inF && !F.lines.has(o.line)) a = 0; if (inF && !o.vol) t = o.em ? 0 : F.line || o.mat === 'white' ? .35 : .9; }
      else if (o.cls === 'hull') { g = o.wl ? 0 : 1; a = hull * (o.wl ? 1 : .9); }
      else if (o.cls === 'flow') { a = E.on[o.line] * (1 - ramp(0, .1, ap)) * (o.out ? Math.max(wide, E.outs.has(o.line) ? 1 : 0) : 1); if (F && !F.lines.has(o.line)) a *= .1; if (E.dead.has(o.key)) a *= .1; if (o.line === 'air') a *= E.live; if (o.line === 'oil') a *= ramp(.05, .3, E.see); }
      if (hov && !inF) { t = Math.max(t, .75); g *= .3; d = 0; } if (E.bad && E.bad === o.stop) { t = 1; g = o.big ? sg * .6 : 0; d = 0; if (o.cls === 'boat' && !o.vol) a = 1; }
      if (E.raw && inF) t = d = 0; near(o, 'g', g, q); near(o, 't', t, q); near(o, 'd', d, q); if (o.cls !== 'gas') near(o, 'a', a, q);
    }
    return moving;
  };
  E.badColor = on => { for (const o of objs) if (o.stop && o.cls !== 'flow') o.u.uTint.value.copy(linear(on && E.bad === o.stop ? '#ff5a45' : LINES[o.line]?.col || '#ffe27a').multiplyScalar(.8)); };
  const M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), P0 = V3(), tmp = V3(), shiftBy = (M, x, y, z) => { M.elements[12] += x; M.elements[13] += y; M.elements[14] += z; }, dye = (from, to) => { const a = linear(from), b = linear(to); return k => (v, f) => v.copy(a).lerp(b, f[k]); };
  const HOT = { block: 'metal', head: 'metal', crank: 'bearing', mains: 'bearing' }, away = { m: (M, f) => shiftBy(M, 0, -135 * f.pf, 55 * f.pf) }, elbowOff = { m: (M, f) => shiftBy(M, -30 * f.el, 55 * f.el, -120 * f.el) };
  const FX = { // what moves while something is being fixed
    sc_handle: { m: (M, f) => M.multiply(M4.makeRotationZ(-90 * DEG * f.handle)) }, alt: { m: (M, f) => shiftBy(M, 0, -4 * f.alt, 16 * f.alt) }, pula: { m: (M, f) => shiftBy(M, 0, -4 * f.alt, 16 * f.alt) },
    pf_body: { ...away, c: dye('#e8e6df', '#a08c70')('dirt') }, pf_bowl: { ...away, c: dye('#ff5d7d', '#2c160d')('dirt') }, pf_drain: away,
    thst: { m: (M, f) => shiftBy(M, -75 * f.th, 95 * f.th, 70 * f.th) }, elbow: { ...elbowOff, c: dye('#79858f', '#2e2620')('soot') }, bore: elbowOff, carbon: { ...elbowOff, a: f => ramp(0, .5, f.soot) } };
  E.draw = () => {
    const a = C.az * DEG, e = C.el * DEG, f = V3(Math.cos(e) * Math.cos(a), -Math.sin(e), Math.cos(e) * Math.sin(a)), d = dist(), rise = 230 * E.apart * (1 - E.apart) - 70 * E.apart;
    P0.set(C.x, C.y + rise, C.z); cam.position.copy(P0).addScaledVector(f, -d); cam.up.set(0, 1, 0); cam.lookAt(P0); cam.near = Math.max(8, d * .12); cam.far = d * 3 + 6000; const down = Math.round(clamp(H * .035, 10, 22)); const sl = Math.round(E.shift || 0); cam.setViewOffset(W + 2 * sl, H + 2 * down, 2 * sl, 0, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const R = shared.uR.value.crossVectors(f, V3(0, 1, 0)).normalize(), U = shared.uU.value.crossVectors(R, f); shared.uF.value.copy(f); shared.uK.value.copy(R).multiplyScalar(-.45).addScaledVector(U, .8).addScaledVector(f, -.62).normalize(); shared.uShade.value = (1 - ramp(0, .25, E.apart)) * (1 - ramp(0, .45, E.see));
    // gas and spray
    XC.forEach((x, k) => {
      const al = ((E.th - FIRE[k]) % 720 + 720) % 720, y = pist(al * DEG) + 42.3, g = gas[k], c = g.u.uCol.value; let A, em = 0;
      if (al < 180) { const u = al / 180; c.copy(hexes.hot).lerp(hexes.out, u ** .7); A = lerp(.95, .34, u ** .6); em = 1.1 * (1 - Math.min(1, u * 2)); } else if (al < 360) { c.copy(hexes.exh).multiplyScalar(.7); A = .34; } else if (al < 540) { c.copy(hexes.air).multiplyScalar(.9); A = .3; } else { const u = (al - 540) / 180; c.copy(hexes.air).multiplyScalar(.9).lerp(hexes.sq, u ** 2.2); A = lerp(.3, .75, u ** 1.5); em = .25 * u ** 3; }
      const hide = (1 - ramp(0, .1, E.apart)) * (E.focus && !E.focus.stops.has('cyl') && !E.focus.stops.has('piston') ? .35 : 1); g.u.uEm.value = em; g.a = A * hide * (1 - .5 * ramp(.6, 1, E.see)); g.base.makeScale(37.4, Math.max(1.2, 215.5 - y), 37.4).setPosition(x, y, 0);
      const s = al > 704 ? (al - 704) / 16 : al < 14 ? 1 - al / 14 : 0; spray[k].a = E.on.fuel && !E.noSpray ? .85 * s * hide : 0; spray[k].base.makeScale(.5 + .4 * s, .35 + .65 * s, .5 + .4 * s).setPosition(x, 214.5, 10);
    });
    const fx = E.fx, clear = (1 - ramp(0, .1, E.apart)); const lvl = 5 + 58 * fx.pool; pool.a = (E.focus ? E.focus.lines.has('oil') : fx.pool < .98) ? .5 * E.on.oil * ramp(.1, .4, E.see) * clear : 0; pool.base.makeScale(1, lvl, 1).setPosition(0, lvl - 121, 0);
    joint.a = E.leak ? 1 : 0; joint.u.uCol.value.copy(linear(fx.joint > .6 ? '#c4c9d0' : '#ff5a45')); joint.u.uEm.value = .45 * (1 - fx.joint); joint.base.makeRotationX(fx.joint * 4).setPosition(262, 222, 330);
    bubbles.forEach((b, i) => { const on = E.on.fuel && i < Math.round(fx.bubbles * 16), top = fx.bleed > .5 ? bubFF + 95 : bubEnd, q = (bubPh + i / 16) % 1 * top; b.a = on ? 1 : 0; if (!on) return; const up = Math.max(0, q - bubFF) * (fx.bleed > .5 ? 1 : 0); onLine(up ? bubFF : q, tmp); const r = (5.4 + i * 7 % 5 * .55) * (1 - .7 * up / 95); b.base.makeScale(r, r, r).setPosition(tmp.x, tmp.y + up, tmp.z - (up ? 14 : 0)); });
    for (const f of Object.values(flow)) {
      const l = f.key.split('.')[0], g = E.gaps[l], u = f.u; if (g && g[0] < g[1]) u.uGap.value.set(along(l, g[0]), along(l, g[1])); else u.uGap.value.set(1e9, -1e9); u.uStill.value = E.still[l] ? 1 : 0;
      if (l === 'cool') { const h = E.heat.cool, o = E.heat.out; f.key === 'cool.hx' ? u.uHeat.value.set(h, o) : f.key === 'cool.back' ? u.uHeat.value.set(o, o) : u.uHeat.value.set(h, h); }
    }
    lever.base.makeTranslation(0, PY + 16, PZ).multiply(M4.makeRotationX((25 - 50 * E.throttle) * DEG)).multiply(M4.makeTranslation(0, -PY - 16, -PZ));
    for (const o of objs) {
      const F = FX[o.id]; o.fa = 1; if (F && F.a) o.fa = F.a(E.fx); const vis = o.a * o.fa > .01; o.m.visible = vis; const see = o.g > .003 || o.a < .997; o.pre.visible = vis && see && !o.vol && o.cls !== 'gas' && (o.g > .003 || o.cls === 'flow'); if (!vis) continue;
      if (o.pose) o.pose(o.base, E.th); const M = o.m.matrixWorld.copy(o.base), ex = o.ex; if (E.apart && (ex[0] || ex[1] || ex[2])) { const s = E.partShift(o); M.elements[12] += s[0]; M.elements[13] += s[1]; M.elements[14] += s[2]; } if (F) { if (F.m) F.m(M, E.fx); if (F.c) F.c(o.u.uCol.value, E.fx); } o.pre.matrixWorld.copy(M);
      const mt = o.m.material; mt.transparent = see || !!o.vol; mt.depthWrite = !(o.g > .003 || o.vol || (o.cls === 'flow' && see)); const u = o.u; u.uG.value = o.g; u.uT.value = o.t; u.uDim.value = o.d; u.uHot.value = HOT[o.id] ? E.heat[HOT[o.id]] : 0; u.uA.value = o.a * o.fa * (o.cls === 'shell' && o.g > .5 ? 1 - .35 * o.d : 1);
    }
    gl.render(scene, cam); if (E.inset && E.insetBox) drawInset();
  };
  // ---------------------------------------------------------------- see-inside views, drawn in a corner of the same picture
  const mat4 = () => new THREE.Matrix4(), Tm = (x, y, z) => mat4().makeTranslation(x, y, z), Rx = a => mat4().makeRotationX(a * DEG), Rz = a => mat4().makeRotationZ(a * DEG), Sm = (x, y, z) => mat4().makeScale(x, y, z), I = mat4(), mul = (...m) => m.reduce((a, b) => a.multiply(b), mat4());
  const COLD = linear('#f3ead2'), MELT = linear('#ff9d3c');
  function bench(view) {
    const sc = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, 5, 3000); sc.autoUpdate = false;
    const bit = (geo, [col, met = 0, ro = .5], o = {}) => {
      const defines = {}, u = { ...shared, uShade: { value: 0 }, uCol: { value: linear(col) }, uMet: { value: met }, uRo: { value: ro }, uEm: { value: o.em || 0 }, uTint: { value: V3(1, 1, 1) }, uT: { value: 0 }, uHot: { value: 0 }, uG: { value: 0 }, uA: { value: o.a ?? 1 }, uDim: { value: 0 }, uGhostCol: { value: V3(1, 1, 1) }, uFace: { value: 1 }, uEdge: { value: 1 }, uRim: { value: 2 } };
      if (o.flow) { defines.FLOW = 1; Object.assign(u, { uPer: { value: o.per || 30 }, uPh: { value: 0 }, uLow: { value: .34 }, uStill: { value: 0 }, uGap: { value: new THREE.Vector2(1e9, -1e9) }, uHeat: { value: new THREE.Vector2(0, 0) }, uSpan: { value: new THREE.Vector2(0, 1) } }); }
      if (o.vol) defines.VOL = 1; if (o.hatch) defines.HATCH = 1; if (o.tone) defines.TONE = 1;
      const m = new THREE.Mesh(typeof geo === 'string' ? G[geo] : geo, new THREE.ShaderMaterial({ uniforms: u, defines, vertexShader: VERT, fragmentShader: FRAG, transparent: !!o.vol, depthWrite: !o.vol, side: THREE.DoubleSide })); m.matrixAutoUpdate = false; m.frustumCulled = false; sc.add(m);
      return { m, u, at: M => { m.matrixWorld.copy(M); }, show: v => { m.visible = !!v; } };
    };
    return { sc, c, bit, view };
  }
  const pipe = (k, r) => tube(inside[k], r, 0)[0], SAWN = ['#b8976a', 0, .75], SAWN2 = ['#cdb68f', 0, .75], BR = MAT.brass, W3 = '#2f7fd6';
  const thermo = (() => {
    const b = bench({ az: 14, el: 9, r: 66, y: 6 }), fix = [b.bit('t_h', MAT.paint), b.bit('t_h_c', SAWN, { hatch: 1 })], seat = [b.bit('t_seat', BR), b.bit('t_seat_c', SAWN2, { hatch: 1 }), b.bit('t_brg', BR), b.bit('t_foot', BR), b.bit('t_pin', MAT.steel)];
    const mv = [b.bit('t_disc', MAT.bright), b.bit('t_cap', ['#c98d4a', 1, .36]), b.bit('t_cap_c', ['#e0b98a', 0, .7])], wax = [b.bit('t_wax', ['#f3ead2'], { em: .3 }), b.bit('t_wax_c', ['#f3ead2'], { em: .3 })], spr = b.bit('t_spr', MAT.steel);
    const f = Object.fromEntries([['t_in', 8], ['t_by', 7], ['t_out', 6.5], ['t_out2', 6.5]].map(([k, r]) => [k, b.bit(pipe(k, r), ['#4fe08a'], { flow: 1, em: .95 })])), pan = b.bit(new THREE.CylinderGeometry(58, 58, 116, 40, 1, true), ['#5fb0ff'], { vol: 1, a: .2 });
    b.up = s => { const op = s.op, M = Tm(0, 24 - 14 * op, 0); mv.forEach(x => x.at(M)); wax.forEach(x => { x.at(Tm(-.4, 24 - 14 * op, 0)); x.u.uCol.value.copy(COLD).lerp(MELT, s.melt); x.u.uEm.value = .25 + .5 * s.melt; }); spr.at(mul(Tm(0, -26, 0), Sm(1, (49 - 14 * op) / 40, 1))); fix.forEach(x => x.show(!s.pan)); pan.show(s.pan); pan.at(Tm(0, 0, 0));
      f.t_in.show(!s.pan); f.t_by.show(!s.pan && op < .7); f.t_out.show(!s.pan && op > .06); f.t_out2.show(!s.pan && op > .06); for (const k in f) { f[k].u.uPh.value = s.ph; f[k].u.uHeat.value.set(s.heat, s.heat); } }; return b;
  })();
  const gov = (() => {
    const b = bench({ az: 18, el: 12, r: 90, y: 28, z: 6 }), sh = b.bit('g_sh', MAT.steel), car = b.bit('g_car', MAT.dark), wt = [0, 1].map(() => b.bit('g_wt', ['#d08a3a', 1, .36])), pin = [0, 1].map(() => b.bit('g_pin', MAT.bright)), slv = b.bit('g_slv', MAT.bright), lev = b.bit('g_lev', ['#6fb7ff', .4, .4]), lp = b.bit('g_lpin', MAT.dark), spr = b.bit('spring', ['#6fe39a', .6, .35]), end = b.bit('g_end', ['#6fe39a', .3, .4]), rack = b.bit('rack', MAT.yellow);
    b.up = s => { const a = 6 + 34 * s.sp, ph = Rz(s.th * .5), z = -34 + 20 * Math.sin(a * DEG) + 9, t = Math.atan2(z + 15 + 6, 58), zz = -6 + Math.tan(t) * 92, ze = 92 - 26 * s.thr; sh.at(ph); car.at(ph); [0, 180].forEach((q, i) => { const M = mul(ph, Rz(q), Tm(0, 26, -34)); pin[i].at(M); wt[i].at(mul(M, Rx(-a))); }); slv.at(mul(Tm(0, 0, z), ph)); lev.at(mul(Tm(0, -58, -6), Rx(t / DEG), Tm(0, 58, 0))); lp.at(Tm(0, -58, -6)); spr.at(mul(Tm(0, 34, zz + 4), Rx(90), Sm(1, (ze - zz - 4) / 40, 1))); end.at(Tm(0, 34, ze)); rack.at(Tm(21.5, 118, -6 + Math.tan(t) * 124 - 95)); }; return b;
  })();
  const film = (() => {
    const N = 96, RS = 60, RB = 78, b = bench({ az: 6, el: 4, r: 100, y: 0 }), g = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), nor = new Float32Array(N * 6), ton = new Float32Array(N * 6), ix = []; for (let k = 0; k < N; k++) { const l = (k + 1) % N; ix.push(k, l, N + l, k, N + l, N + k); for (const j of [k, N + k]) nor[3 * j] = -1; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('tone', new THREE.BufferAttribute(ton, 3)); g.setIndex(ix);
    b.bit('b_shell', ['#a7afb8', 1, .42]); b.bit('b_steelback', MAT.paint); const oil = b.bit(g, ['#ffffff', 0, .35], { tone: 1, em: .55 }), shaft = b.bit('b_shaft', ['#d5dae0', .85, .33]), dot = b.bit('unit', ['#30353b']), RAMP = [[.48, .30, .07], [.85, .5, .1], [1, .72, .18], [1, .93, .55], [1, 1, .95]];
    b.up = s => { const c = RB - RS, a = s.att * DEG, oy = -s.ecc * c * Math.cos(a), oz = s.ecc * c * Math.sin(a), pr = []; let mx = 1e-9; for (let k = 0; k < N; k++) { const q = k / N * 2 * Math.PI - a; mx = Math.max(mx, pr[k] = Math.max(0, Math.sin(q)) * s.ecc / (1 - s.ecc * Math.cos(q) * .985) ** 2.2); }
      for (let k = 0; k < N; k++) { const t = k / N * 2 * Math.PI, ey = -Math.cos(t), ez = Math.sin(t), d = oy * ey + oz * ez, ri = d + Math.sqrt(Math.max(0, RS * RS - oy * oy - oz * oz + d * d)); pos.set([-23, ey * ri, ez * ri], 3 * k); pos.set([-23, ey * RB, ez * RB], 3 * (N + k)); const v = (.12 + .88 * pr[k] / mx * s.press) * 4, i = Math.min(3, Math.floor(v)), col = [0, 1, 2].map(j => lerp(RAMP[i][j], RAMP[i + 1][j], v - i)); ton.set(col, 3 * k); ton.set(col, 3 * (N + k)); }
      g.attributes.position.needsUpdate = g.attributes.tone.needsUpdate = true; oil.show(s.oil > .3); const M = mul(Tm(0, oy, oz), Rx(s.th)); shaft.at(M); shaft.u.uHot.value = s.rub; dot.at(mul(M, Tm(-24.5, 44, 0), Rz(90), Sm(6, 2, 6))); }; return b;
  })();
  const imp = (() => {
    const RW = 40, b = bench({ az: 7, el: 7, r: 54, y: 2 }), sst = (x, p, q) => { x = clamp((x - p) / (q - p)); return x * x * (3 - 2 * x); }, wall = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return RW - 11.5 * (1 - sst(Math.abs(a), 26, 52)); };
    const vane = a => { const path = k => { const tip = wall(a - k) - 2.6, o = []; for (let i = 0; i < 14; i++) { const u = i / 13, t = (a - k * u ** 1.7) * DEG, r = 14 + (tip - 14) * u; o.push([r * Math.cos(t), r * Math.sin(t)]); } return o; }; let lo = 0, hi = 75; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2, p = path(m); let l = 0; for (let j = 1; j < 14; j++) l += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); l < 27.6 ? lo = m : hi = m; } return path((lo + hi) / 2); };
    b.bit('p_h', ['#b8854a', .85, .4]); b.bit('p_b', ['#8d6536', .8, .45]); const wet = [b.bit('p_w', [W3], { em: .32 }), b.bit('p_cav', [W3], { em: .32 })], sh = b.bit('p_sh', MAT.steel), key = b.bit('p_key', MAT.steel), hub = b.bit('unit', ['#363c44', 0, .55]), P = 6 * 13 * 24, g = new THREE.BufferGeometry(), pos = new Float32Array(P * 3), nor = new Float32Array(P * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const bl = b.bit(g, ['#363c44', 0, .55]), io = [[[0, 37, 130], [0, 37, 84]], [[0, 37, -84], [0, 37, -130]]].map(p => b.bit(tube(p, 7, 0)[0], ['#3f9bff'], { flow: 1, em: .95, per: 26 })), wetC = linear(W3), dryC = linear('#1b2026');
    b.up = s => { const rot = s.th * .5; let n = 0; const tri = (A, B, C, N) => { for (const q of [A, B, C]) { pos.set(q, n); nor.set(N, n); n += 3; } };
      for (let i = 0; i < 6; i++) { const p = vane(rot + 60 * i), len = s.torn > .5 && (i === 1 || i === 4) ? 4 : s.torn > .5 && i === 2 ? 9 : 14, L = []; for (let j = 0; j < len; j++) { const a = p[Math.max(0, j - 1)], c = p[Math.min(13, j + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]), w = j < 4 ? 3.6 - .32 * j : j > 11 ? 2.7 : 2.3, nx = -(c[1] - a[1]) / d, ny = (c[0] - a[0]) / d; L.push([p[j][0] + nx * w, p[j][1] + ny * w, p[j][0] - nx * w, p[j][1] - ny * w, nx, ny]); }
        for (let j = 1; j < len; j++) { const a = L[j - 1], c = L[j], v = (q, k, x) => [x, q[k], q[k + 1]]; tri(v(a, 0, -12), v(c, 0, -12), v(c, 2, -12), [-1, 0, 0]); tri(v(a, 0, -12), v(c, 2, -12), v(a, 2, -12), [-1, 0, 0]); for (const [k, sg] of [[0, 1], [2, -1]]) { const N = [0, c[4] * sg, c[5] * sg]; tri(v(a, k, -12), v(c, k, -12), v(c, k, 12), N); tri(v(a, k, -12), v(c, k, 12), v(a, k, 12), N); } if (j === len - 1) { const N = [0, c[5], -c[4]]; tri(v(c, 0, -12), v(c, 2, -12), v(c, 2, 12), N); tri(v(c, 0, -12), v(c, 2, 12), v(c, 0, 12), N); } } }
      g.setDrawRange(0, n / 3); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; const R = Rx(rot); sh.at(R); key.at(R); hub.at(mul(R, Rz(90), Tm(0, -12, 0), Sm(15.5, 24, 15.5))); wet.forEach(x => { x.u.uCol.value.copy(dryC).lerp(wetC, s.wet); x.u.uEm.value = .32 * s.wet; }); io.forEach(x => { x.show(s.wet > .5); x.u.uPh.value = s.ph; }); bl.u.uHot.value = hub.u.uHot.value = s.dry; }; return b;
  })();
  const VIEW = { thermo, gov, film, imp };
  function drawInset() {
    const b = VIEW[E.inset], [x, y, w, h] = E.insetBox, v = b.view, a = v.az * DEG, e = v.el * DEG, f = V3(Math.cos(e) * Math.cos(a), -Math.sin(e), Math.cos(e) * Math.sin(a)), c = b.c, P = V3(0, v.y, v.z || 0); b.up(E.sim); c.aspect = w / h; c.position.copy(P).addScaledVector(f, -v.r / Math.tan(13 * DEG) / Math.min(1, w / h)); c.up.set(0, 1, 0); c.lookAt(P); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    const R = shared.uR.value.crossVectors(f, V3(0, 1, 0)).normalize(), U = shared.uU.value.crossVectors(R, f); shared.uF.value.copy(f); shared.uK.value.copy(R).multiplyScalar(-.45).addScaledVector(U, .8).addScaledVector(f, -.62).normalize();
    gl.setScissorTest(true); gl.setScissor(x, H - y - h, w, h); gl.setViewport(x, H - y - h, w, h); gl.setClearColor(0x181c22, 1); gl.render(b.sc, c); gl.setScissorTest(false); gl.setViewport(0, 0, W, H); gl.setClearColor(0x0d0f13, 1);
  }

  // ---------------------------------------------------------------- what is under the pointer
  const ray = new THREE.Raycaster(), P2 = new THREE.Vector2();
  E.pickAt = (x, y) => {
    P2.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(P2, cam); ray.far = cam.far;
    const hits = ray.intersectObjects(pick.filter(m => m.visible && m.userData.a > .06), false); if (!hits.length) return null;
    const inside = hits.find(h => !(h.object.userData.big && h.object.userData.g > .4)), o = (inside || hits[0]).object.userData; return o.cls === 'flow' ? { line: o.line } : { stop: o.stop, line: o.line };
  };
  return E;
}
