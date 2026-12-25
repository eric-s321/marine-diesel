// The page around the engine: map, gauges, cards, controls, and the small simulation that runs when something breaks.
{
const $ = s => document.querySelector(s), cap = s => s[0].toUpperCase() + s.slice(1);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, wideLayout = matchMedia('(min-width:1040px)');
const S = { sel: null, ride: null, line: null, fault: null, t: 0, mystery: false, verdict: '', run: !calm, hand: 0,
  fixing: false, step: 0, st: 0, hint: false, P: null, rpm: 850, rv: 0, start: 0, stall: false, oil: .49, T: .487, op: .43, rub: 0, dry: 0, ecc: .72, att: -40, puff: 0, gap: { sea: [0, 0], oil: [0, 0], fuel: [0, 0], cool: [6, 5.2] } };
const V = { see: 0, apart: 0, thr: 0 }, tweens = {}, col = l => `var(--${l})`;
let E = null, hold = Player.dlg.open, dirty = 3;

// ---------------------------------------------------------------- map
const mapEl = $('#map'), round = (p, r = 34) => {
  const loop = p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]; let d = 'M' + p[0];
  for (let i = 1; i < p.length; i++) { if (i === p.length - 1) { d += loop ? 'Z' : 'L' + p[i]; break; } const [a, b, c] = [p[i - 1], p[i], p[i + 1]], u = (q, s) => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]), k = Math.min(s, l / 2) / l; return [b[0] + (q[0] - b[0]) * k, b[1] + (q[1] - b[1]) * k].map(x => +x.toFixed(1)); }; d += `L${u(a, r)}Q${b} ${u(c, r)}`; }
  return d;
};
{
  const curl = (x, y) => { const pt = a => [x + 30 * Math.cos(a), y + 30 * Math.sin(a)].map(v => +v.toFixed(1)), e = pt(4.6); return `<path d="M${pt(-.5)}A30 30 0 1 1 ${e}M${e[0] - 15},${e[1] + 2}L${e}L${e[0] + 5},${e[1] + 17}" fill="none" stroke="var(--power)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`; };
  let h = MAP.lines.map((m, i) => { const d = round(m.pts), k = `fill="none" stroke-linecap="round" stroke-linejoin="round"`; return `<g class="ln" data-l="${m.l}" data-i="${i}"><path class="ghost" d="${d}" ${k} stroke-width="8"/><path class="track" d="${d}" ${k} stroke="${col(m.col)}" stroke-width="10"/>${m.arrow ? `<path class="track2" d="M1938,72L1967,96L1938,120" ${k} stroke="${col(m.col)}" stroke-width="10"/>` : ''}<path class="hit" data-line="${m.l}" d="${d}" style="fill:none;stroke:transparent;stroke-width:46;cursor:pointer"/></g>`; }).join('');
  h += `<text x="1965" y="52" text-anchor="end" style="font-size:34px;fill:var(--exh)" class="ln" data-l="air">overboard</text>`;
  const lineOf = id => MAP.lines.find(m => m.stops.includes(id));
  const stop = (id, body, box) => { const s = STOPS[id]; return `<g class="st" data-stop="${id}" data-ls="${s.line.join(' ')}" tabindex="0" role="button" aria-label="${s.name}, on the ${s.line.map(l => LINES[l].name.toLowerCase()).join(' and ')} line"><rect class="hit" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" rx="14"/>${body}</g>`; };
  for (const [id, [x, y, dx, dy, an]] of Object.entries(MAP.at)) {
    const c = col(lineOf(id).col), n = STOPS[id].name, w = Math.max(120, n.length * 21 + 16), bx = x + dx - (an === 'middle' ? w / 2 : an === 'end' ? w - 8 : 8), cu = MAP.curls.includes(id);
    h += stop(id, `<circle class="halo" cx="${x}" cy="${y}" r="${cu ? 44 : 27}" stroke="${c}"/><circle class="ring" cx="${x}" cy="${y}" r="13" fill="var(--bg)" stroke="${c}" stroke-width="7"/>${cu ? curl(x, y) : ''}<text x="${x + dx}" y="${y + dy}" text-anchor="${an}">${n}</text>`, an === 'start' ? [x - 34, y - 48, w + 60, 96] : [bx, dy < 0 ? y - 84 : y - 34, w, 118]);
  }
  h += stop('cyl', `<circle class="halo" cx="960" cy="262" r="101" stroke="#ff9a4d"/><circle class="ring" cx="960" cy="262" r="86" fill="var(--bg)" stroke="#ff9a4d" stroke-width="8"/><text x="960" y="254" text-anchor="middle">cylinder</text><text x="960" y="296" text-anchor="middle" style="fill:#ff9a4d">the burn</text>`, [866, 168, 188, 188]);
  h += stop('crank', `<rect class="halo" x="1182" y="224" width="160" height="76" rx="38" stroke="var(--power)"/><rect class="ring" x="1196" y="238" width="132" height="48" rx="24" fill="var(--bg)" stroke="var(--ink)" stroke-width="6"/><text x="1262" y="214" text-anchor="middle">crankshaft</text>`, [1150, 172, 224, 122]);
  h += stop('hx', `<rect class="halo" x="1290" y="804" width="80" height="210" rx="40" stroke="var(--cool)"/><rect class="ring" x="1304" y="818" width="52" height="182" rx="26" fill="var(--bg)" stroke="var(--ink)" stroke-width="6"/><text x="1384" y="900">heat</text><text x="1384" y="942">exchanger</text>`, [1284, 798, 330, 222]);
  h += Object.entries(MAP.names).map(([l, [x, y]]) => `<g class="nm" data-line="${l}" data-l="${l}" tabindex="0" role="button" aria-label="${LINES[l].name} line"><rect class="hit" x="${x - 14}" y="${y - 52}" width="${LINES[l].name.length * 27 + 26}" height="78" rx="14"/><text x="${x}" y="${y}" style="fill:${col(l)}">${LINES[l].name}</text></g>`).join('');
  h += `<g>${curl(1454, 748)}<text x="1502" y="742" style="fill:var(--power)">driven by</text><text x="1502" y="784" style="fill:var(--power)">the crank</text></g>`;
  mapEl.innerHTML = h;
}
const track = MAP.lines.map((m, i) => { const p = mapEl.querySelector(`.ln[data-i="${i}"] .track`), n = p.getTotalLength(), at = {}; const pts = Array.from({ length: 241 }, (_, k) => p.getPointAtLength(n * k / 240)); for (const s of m.stops) { const q = MAP.at[s] || (s === 'hx' ? [1330, m.l === 'sea' ? 972 : 846] : [1262, 262]); let b = 1e9; pts.forEach((v, k) => { const d = Math.hypot(v.x - q[0], v.y - q[1]); if (d < b - .5) { b = d; at[s] = n * k / 240; } }); } return { p, n, at, m }; });

/** Which stops and lines stand out. What still flows is painted by flowMap(). */
function paintMap() {
  const f = S.fault, open = f && !S.mystery, bad = open && isBad(), now = open && S.fixing ? stepNow().at : null, F = focusOf(); mapEl.classList.toggle('focus', !!F);
  mapEl.querySelectorAll('.ln,.nm').forEach(g => { g.classList.toggle('hl', !!F && F.lines.has(g.dataset.l)); g.classList.toggle('off', g.dataset.l in V_on && !V_on[g.dataset.l]); });
  mapEl.querySelectorAll('.st').forEach(g => { const id = g.dataset.stop, ls = g.dataset.ls.split(' '), is = x => x === id || STOPS[x]?.near === id; g.classList.toggle('sel', S.sel ? is(S.sel) : is(now)); g.classList.toggle('hl', !!F && ([...F.stops].some(is) || ls.some(l => F.lines.has(l)))); g.classList.toggle('off', ls.every(l => l in V_on && !V_on[l])); g.classList.toggle('broken', !!bad && f.at === id); });
}
let painted = '';
function flowMap() { // dots where a line has run dry or stands still, orange where the coolant is hot
  const show = S.fault && !S.mystery, hot = show ? ramp(.6, 1, S.T) : 0, gap = track.map((t, i) => { const g = t.m.l === 'power' ? (i === 8 && S.P && !S.P.belt ? [0, 9] : null) : i === 0 || i === 1 ? null : S.gap[t.m.l]; if (!show || !g || g[0] >= g[1]) return ''; const at = u => u < 0 ? 0 : u >= t.m.stops.length ? t.n : u > t.m.stops.length - 1 ? lerp(t.at[t.m.stops[t.m.stops.length - 1]], t.n, u - t.m.stops.length + 1) : lerp(t.at[t.m.stops[Math.floor(u)]], t.at[t.m.stops[Math.ceil(u)]], u % 1); const a = at(g[0]), b = at(g[1]); return `${a.toFixed(0)} ${(b - a).toFixed(0)} 99999`; });
  const k = gap.join('|') + hot.toFixed(2) + (S.rpm < 100 && show); if (k === painted) return; painted = k; mapEl.classList.toggle('asleep', !!show && S.rpm < 100);
  track.forEach((t, i) => { t.p.parentNode.classList.toggle('dead', !!gap[i]); t.p.style.strokeDasharray = gap[i]; if (t.m.l === 'cool') t.p.style.stroke = hot > .02 ? `rgb(${[0, 1, 2].map(j => Math.round(lerp([111, 227, 154][j], [255, 110, 64][j], hot))).join()})` : ''; });
  const dry = new Set(); track.forEach((t, i) => { if (!gap[i]) return; const g = t.m.l === 'power' ? [0, 9] : S.gap[t.m.l]; t.m.stops.forEach((s, u) => { if (u > g[0] + .02 && u < g[1] && !/^(hx|elbow)$/.test(s)) dry.add(s); }); }); mapEl.querySelectorAll('.st').forEach(g => g.classList.toggle('starved', dry.has(g.dataset.stop)));
}
// for the guessing game. down: working fine but getting nothing. ok: also counts as finding it
const CUT = {
  shut: { down: ['strain', 'rwp', 'hx', 'elbow'] }, belt: { down: ['wpump', 'block', 'head', 'thst', 'hx', 'alt'] }, clog: { down: ['lift', 'ff', 'ipump', 'inj', 'cyl'] },
  air: { down: ['ff', 'ipump', 'inj', 'cyl'], ok: ['tank', 'pf', 'lift'] }, oil: { down: ['opump', 'of', 'gal', 'brg'], ok: ['sump', 'dip'] }, stat: { down: ['hx'] }, choke: { down: ['intake', 'cyl', 'exman'] }
};
const V_on = { air: true, fuel: true, oil: true, cool: true, sea: true };

// ---------------------------------------------------------------- gauges
{
  const A = 140.4, B = 259.2, p = (u, r) => { const a = (A + B * u) * DEG; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)].map(v => v.toFixed(1)); }, arc = (a, b, r) => `M${p(a, r)}A${r} ${r} 0 ${b - a > .69 ? 1 : 0} 1 ${p(b, r)}`;
  const dial = (id, c, red) => `<svg viewBox="0 0 100 92" aria-hidden="true"><path d="${arc(0, 1, 44)}" fill="none" stroke="#f2f0ea" stroke-width="4" stroke-linecap="round"/>${red ? `<path d="${arc(...red, 38)}" fill="none" stroke="var(--bad)" stroke-width="7"/>` : ''}${[0, .2, .4, .6, .8, 1].map(u => `<path d="M${p(u, 42)}L${p(u, 34)}" stroke="#f2f0ea" stroke-width="3"/>`).join('')}<g id="${id}" transform="rotate(${A} 50 50)"><path d="M50 50H80" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="50" r="6" fill="${c}"/></g></svg>`;
  $('#helm').innerHTML = `<div>${dial('nR', 'var(--ink)')}<span id="rpm">850 rpm</span></div><div>${dial('nO', 'var(--oil)', [0, .14])}oil</div><div>${dial('nT', 'var(--cool)', [.86, 1])}temp</div>
  <div id="side" class="wet" role="img" aria-label="Over the side"><svg viewBox="0 0 100 92" aria-hidden="true"><path d="M4 0H46C44 30 40 58 34 78H4Z" fill="#dfe3e6"/><path d="M4 0H46L45 9H4Z" fill="#5fb0ff"/><path d="M0 80Q12 74 25 80T50 80T75 80T100 80V92H0Z" fill="#23507f"/><path d="M36 40H48V51H35Z" fill="#7d858f"/><ellipse cx="48" cy="45.5" rx="2.6" ry="5.5" fill="#22262b"/>
  <g class="spit" fill="none" stroke="#8cc8ff" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="5 7"><path d="M50 43Q68 44 78 79"/><path d="M50 46Q62 49 68 79"/><path d="M50 48Q58 53 59 79"/></g><g class="puff" fill="#565d66"><circle cx="60" cy="38" r="7"/><circle cx="71" cy="30" r="10"/><circle cx="85" cy="20" r="13"/></g></svg>over the side</div>
  <div class="lamps"><span id="lO">oil alarm</span><span id="lC">charge</span></div>`;
}
const needle = (id, v) => $(id).setAttribute('transform', `rotate(${(140.4 + 259.2 * clamp(v)).toFixed(1)} 50 50)`);

// What is true when everything works, what each breakdown changes, and how the loose parts sit.
const FINE = { eng: 1, sea: 1, belt: 1, stat: 1, supply: 1, air: 0, leak: 0, oil: 1, breathe: 1, hx: 1, cool: null, warm: 1, hold: 0, floor: 0, pan: 0, lim: 1 };
const REST = { handle: 0, belt: 1, alt: 0, pf: 0, dirt: 0, th: 0, el: 0, soot: 0, pool: 1, joint: 0, bubbles: 0, bleed: 0, torn: 0 };
const ONSET = { shut: [{ sea: 0 }, { handle: 1, torn: 1 }], belt: [{ belt: 0 }, { belt: 0 }], clog: [{ supply: 0 }, { dirt: 1 }], air: [{ air: 1, leak: 1 }, { bubbles: 1 }], oil: [{ oil: 0 }, { pool: 0 }], stat: [{ stat: 0 }, {}], choke: [{ breathe: 0 }, { soot: 1 }] };
const stepNow = () => FIXES[S.fault.id].steps[S.step], fxT = {};
const isBad = () => { if (!S.fixing) return true; const c = FIXES[S.fault.id].steps.findIndex(x => x.cured); return S.step < c || (S.step === c && S.st < 2.8); };
function params() { const f = S.fault, p = { ...FINE }; if (!f) return p; Object.assign(p, ONSET[f.id][0]); if (S.fixing) for (let i = 0; i <= S.step; i++) Object.assign(p, FIXES[f.id].steps[i].set); return p; }
function animate(k, to, d = 1, wait = 0) { if (calm) { E.fx[k] = to; return; } fxT[k] = { a: E.fx[k], b: to, t: -wait, d }; }
function moveParts(dt) { for (const k in fxT) { const w = fxT[k]; w.t += dt; if (w.t < 0) continue; E.fx[k] = lerp(w.a, w.b, ramp(0, 1, w.t / w.d)); if (w.t >= w.d) delete fxT[k]; } }

/** The engine as you would feel it from the helm: speed, heat, oil and what comes out over the side. dt in seconds; returns degrees turned. */
function simulate(dt) {
  const f = S.fault, id = f?.id, P = S.P = params(), G = S.gap, fx = E.fx, t = S.t += dt, asked = 850 + V.thr * 2650, turning = S.rpm > 100; S.st += dt; S.puff = Math.max(0, S.puff - (S.rpm > 300 ? dt : 0));
  // a stream empties behind a blockage and refills once it is clear. gap = [refilled up to, empty down to], counted in stops
  const stream = (g, ok, from, end, out, back) => { if (!turning) return; if (!ok) { if (g[0] >= g[1]) g[1] = from; g[0] = from; g[1] = Math.min(end, g[1] + dt * out); } else if (g[0] < g[1]) { g[0] += dt * back; if (g[0] >= g[1]) g[0] = g[1] = 0; } }, empty = (g, u) => g[0] < g[1] && g[0] <= u && g[1] > u;
  stream(G.sea, P.sea, 0, 4.4, 1.9, .85); stream(G.oil, P.oil, 0, 5.2, 2.2, 1.2); if (id !== 'clog' || t > 2.2 || P.supply) stream(G.fuel, P.supply, 1, 5.4, .62, 1.5);
  const c = G.cool; if (!P.belt) { c[0] = -1; c[1] = 5.2; } else if (S.op < .05) { c[0] = 3; c[1] = 5.2; } else if (c[0] < c[1] && turning) c[0] = Math.max(3, c[0]) + dt * 1.1;
  // speed: cranking, then the governor chasing the speed you asked for
  if (f && !S.fixing) S.stall = (id === 'clog' && G.fuel[1] > 5.2) || (id === 'air' && t > 6.5);
  if (!P.eng || S.stall) { S.rpm *= Math.exp(-dt * 2.2); if (S.rpm < 70) S.rpm = 0; S.rv = 0; }
  else if (S.start > 0) { S.start = Math.max(.01, S.start - dt); S.rpm += (230 - S.rpm) * (1 - Math.exp(-dt * 7)); if (S.start <= .01 && !empty(G.fuel, 5)) { S.start = 0; S.rv = 500; } }
  else {
    let goal = asked; if (id === 'clog' && !P.supply) goal *= 1 - .6 * clamp((G.fuel[1] - 1) / 4); if (id === 'air' && P.air && t > 2.5) goal *= .7 + .28 * Math.sin(t * 6); if (!P.breathe) goal = Math.min(goal, 2040);
    goal *= P.lim; const gv = E.inset === 'gov', w = gv ? 2.1 : 3.2, z = gv ? .22 : S.fixing ? .55 : 1; // slower and springier while you watch the governor
    S.rv += (w * w * (goal - S.rpm) - 2 * z * w * S.rv) * dt; S.rpm = clamp(S.rpm + S.rv * dt, 0, 3950);
  }
  const live = S.rpm > 300 && !S.start, seaOK = !(G.sea[0] < G.sea[1]);
  // heat: the burn puts it in, and it leaves only through an open thermostat, moving coolant and cold seawater
  S.op += ((P.stat ? clamp((S.T - .4) / .2) : 0) - S.op) * (1 - Math.exp(-dt)); const carry = S.op * P.belt * (seaOK ? 1 : 0) * P.hx;
  if (live) { S.T += dt * .38 * ((.7 + .6 * S.rpm / 3500) * .2 * P.warm - carry * (S.T - .1)); if (P.floor && S.T < P.floor) S.T += dt * .14; if (P.hold) S.T = Math.min(S.T, Math.max(P.hold, S.T - dt * .2)); } else if (P.cool !== null) S.T += (P.cool - S.T) * (1 - Math.exp(-dt * .9)); S.T = clamp(S.T, 0, 1.08);
  const oilOK = !empty(G.oil, 3); S.oil += ((turning && oilOK ? .36 + .4 * Math.min(1, S.rpm / 2600) : 0) - S.oil) * (1 - Math.exp(-dt * 2.4));
  const ease = (k, to, r) => S[k] += (to - S[k]) * (1 - Math.exp(-dt * r)), float = turning && S.oil > .2 && !(E.inset === 'film' && S.st < 1); ease('rub', live && S.oil < .1 ? 1 : 0, .6); ease('ecc', float ? .72 : .985, 1.5); ease('att', float ? -40 : 0, 1.5); if (S.fixing && fx.torn < .5) S.dry = 0; else ease('dry', turning && empty(G.sea, 2) ? 1 : 0, .35);
  const hot = ramp(.6, 1, S.T), F = E.flow; E.heat = { cool: hot, out: hot * (1 - Math.min(1, carry * 2.2)), metal: hot * .85, bearing: S.rub }; E.gaps = f ? G : {}; E.still = { cool: 1 }; E.live += ((live ? 1 : 0) - E.live) * (1 - Math.exp(-dt * 4));
  for (const k in F) F[k].run = /^cool\.(th_hx|hx|back)$/.test(k) ? (S.op > .05 ? clamp(.35 + 1.5 * S.op, 0, 1.8) : 0) : k.startsWith('cool') ? P.belt : id === 'clog' && !P.supply && k.startsWith('fuel') && k !== 'fuel.tank_pf' ? .3 : /^(air|exh)/.test(k) && !P.breathe ? .45 : 1;
  E.beltOn = P.belt && fx.belt > .97; E.leak = id === 'air' && !S.mystery; E.bubSpeed = turning ? S.rpm / 850 : fx.bleed > .5 ? 1.7 : 0; E.noSpray = !live || (id === 'air' && P.air && Math.sin(t * 5) > -.4); E.blow(dt);
  const load = S.rpm / 3500, op = P.pan ? 0 : S.op; S.sp = clamp(.6 - .28 * load + (S.rpm - asked) / 900); S.dop = (op - (S.was ?? op)) / dt; S.was = op;
  E.sim = { op, melt: P.pan ? 1 : ramp(.34, .55, S.T), heat: hot, ph: F['cool.up'].u.uPh.value, pan: P.pan, sp: S.sp, thr: V.thr, th: E.th, ecc: S.ecc, att: S.att, press: float ? 1 : 0, oil: oilOK ? 1 : 0, rub: S.rub, torn: fx.torn, wet: empty(G.sea, 2) ? 0 : 1, dry: S.dry };
  S.out = { live: turning, water: turning && !empty(G.sea, 4), smoke: live && ((!P.breathe && (t > 4 || S.fixing)) || S.puff > 0), charge: live && P.belt, low: S.oil < .12 };
  return S.rpm / 850 * 150 * dt;
}
let shown = '';
function gauges() {
  const o = S.out || { water: true, charge: true }; needle('#nR', S.rpm / 4000); needle('#nO', S.oil); needle('#nT', S.T);
  const k = [Math.round(S.rpm / 50) * 50, !!o.water, !!o.smoke, !!o.low, !!o.charge].join(); if (k === shown) return; shown = k;
  $('#rpm').textContent = (Math.round(S.rpm / 50) * 50).toLocaleString('en-US') + ' rpm'; const s = $('#side'); s.classList.toggle('wet', !!o.water); s.classList.toggle('smoky', !!o.smoke); s.setAttribute('aria-label', `Over the side: ${o.water ? 'water coming out' : 'no water'}${o.smoke ? ', black smoke' : ''}`);
  $('#lO').classList.toggle('lit', !!o.low); $('#lC').classList.toggle('lit', !o.charge);
}

// ---------------------------------------------------------------- what is selected
function focusOf() {
  if (S.sel) { const s = STOPS[S.sel]; return { stops: new Set([S.sel]), also: new Set(s.with || []), lines: new Set(s.line) }; }
  if (S.line) { const l = LINES[S.line], st = new Set(l.stops); if (S.line === 'power') ['gears', 'cam', 'valve', 'belt', 'alt', 'bat', 'start'].forEach(s => st.add(s)); return { stops: st, also: new Set(), lines: new Set([S.line]), line: true }; }
  if (S.fault && S.fixing && !S.mystery) { const x = stepNow(); return x.view ? null : { stops: new Set([x.at]), also: new Set(STOPS[x.at].with || []), lines: new Set(x.at === 'hx' ? ['cool', 'sea'] : [x.line || STOPS[x.at].line[0]]) }; }
  return null;
}
const OUTSIDE = ['tank', 'pf', 'seacock', 'strain', 'muff', 'bat', 'prop'], BESIDE = [...OUTSIDE, 'lift', 'rwp', 'elbow', 'gbox']; // parts that live off the engine, and their neighbours
function apply(move = true) {
  const s = STOPS[S.sel], f = S.fault, open = f && !S.mystery, x = open && S.fixing ? stepNow() : null; paintMap(); if (!E) return; dirty = 3;
  E.focus = focusOf(); E.on = Object.fromEntries(Object.entries(V_on).map(([k, v]) => [k, v ? 1 : 0])); E.bad = open && isBad() && (!S.fixing || f.id === 'shut') ? f.at : null; E.badColor(!!E.bad); E.raw = x?.raw ? 1 : 0;
  E.outs = new Set(S.sel ? BESIDE.includes(S.sel) ? [S.ride] : [] : S.line ? [S.line] : x ? x.line ? [x.line] : BESIDE.includes(x.at) ? [STOPS[x.at].line[STOPS[x.at].line.length - 1]] : [] : open && OUTSIDE.includes(f.at) ? [f.line] : []);
  pip(S.sel || S.line ? null : x?.inset); if (!move) return;
  if (x && !s && !S.line) { if (V.see < .4) tween('see', .5, .9); if (x.view) { home(x.view); return; } const v = x.line ? LINES[x.line].view : STOPS[x.at].view, q = v[3]; E.go({ az: v[0], el: v[1], r: v[2] * (x.line ? 1 : 1.12), x: q[0], y: q[1], z: q[2], ...(v[4] ? { w: v[4] } : {}) }, 1.3); far(''); return; }
  const v = s ? s.view : S.line ? LINES[S.line].view : open ? STOPS[f.at].view : null;
  if (v && V.apart > .12) { const a = E.anchor(S.sel || (open ? f.at : LINES[S.line].stops[0])); E.go(S.line && !S.sel ? { az: v[0], el: v[1], r: 330, x: 40, y: 60, z: 0 } : { az: v[0], el: v[1], r: 190, x: a[0] * .75, y: a[1] * .75, z: a[2] * .6 }); }
  else if (v) { const t = v[3] || [40, 118, 0], k = open && !s && !S.line ? 1.25 : 1; E.go({ az: v[0], el: v[1], r: v[2] * k, x: t[0], y: t[1], z: t[2], ...(v[4] ? { w: v[4] } : {}) }); if ((s?.see || s?.line.includes('oil') || open || S.line) && V.see < .4) tween('see', .5, .9); }
  far(v ? '' : null);
}
function select(id, line, from) {
  const s = STOPS[id]; S.ride = s.line.includes(line) ? line : s.line.includes(S.ride) ? S.ride : s.line[0]; S.sel = id; S.line = null; S.verdict = '';
  if (S.fault && S.mystery) { const c = CUT[S.fault.id]; if (id === S.fault.at || c.ok?.includes(id)) { S.mystery = false; S.sel = null; S.verdict = 'Found it.'; } else S.verdict = c.down.includes(id) ? 'Not doing its job, but not broken either. Look at what comes before it.' : 'Nothing wrong with this one.'; }
  for (const l of s.line) if (l in V_on && !V_on[l] && l === S.ride) { V_on[l] = true; switches(); }
  card(); apply(); if (from === '3d' && !wideLayout.matches) $('#card').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); keepInView(S.sel ? STOPS[id].near || id : null);
}
function openLine(l) { S.line = l; S.sel = null; S.ride = l; S.verdict = ''; if (l in V_on && !V_on[l]) { V_on[l] = true; switches(); } card(); apply(); }
function close() { S.sel = S.line = S.ride = null; S.verdict = ''; card(); apply(!!S.fault && !S.mystery); if (!S.fault || S.mystery) home('engine'); }
function keepInView(id) { const b = $('.scroll'), p = MAP.at[id] || { cyl: [960], crank: [1262], hx: [1330] }[id]; if (!p || b.scrollWidth <= b.clientWidth + 4) return; b.scrollTo({ left: p[0] / 2000 * b.scrollWidth - b.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' }); }
matchMedia('(orientation:landscape)').addEventListener('change', () => { if (S.sel || S.line || S.fault) setTimeout(() => { if (!wideLayout.matches) $('#card').scrollIntoView({ block: 'start' }); }, 250); }); // turned the phone: keep the place
const showCard = () => { if (!wideLayout.matches) $('#card').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); };
function breakIt(f, mystery) {
  if (!S.fault) S.thr0 = V.thr; settle(); Object.assign(S, { fault: f, t: 0, st: 0, mystery: !!mystery, fixing: false, step: 0, hint: false, sel: null, line: null, ride: null, verdict: '' }); if (!S.run) running(true);
  if (E) E.beltNew = 0; if (E) for (const [k, to] of Object.entries(ONSET[f.id][1])) animate(k, to, { belt: .9, pool: 1.6, dirt: 3 }[k] || .8);
  if (f.throttle && V.thr < f.throttle) tween('thr', f.throttle, 1.2); if (mystery) { tween('see', 0, .8); home('engine'); } if (V.apart > 0) tween('apart', 0, .8); card(); faultRow(); apply(!mystery); showCard();
}
/** Everything whole and running again, straight away. */
function settle() { if (!E) return; for (const k in fxT) delete fxT[k]; Object.assign(E.fx, REST); S.gap = { sea: [0, 0], oil: [0, 0], fuel: [0, 0], cool: [6, 5.2] }; S.stall = false; S.puff = 0; if (S.rpm < 300) S.start = 1; if (S.T > .56 || S.T < .4) S.T = .5; S.op = .45; }
function fix() { settle(); Object.assign(S, { fault: null, mystery: false, fixing: false, hint: false, verdict: '', sel: null, line: null, ride: null }); card(); faultRow(); apply(false); if (V.see < .4) tween('see', .5, .9); if (V.thr !== S.thr0) tween('thr', S.thr0, 1); home('engine'); }
/** Go to one step of the repair and act it out. */
function toStep(i) {
  const X = FIXES[S.fault.id], x = X.steps[i], back = i < S.step || !S.fixing; Object.assign(S, { fixing: true, step: i, st: 0, stall: false, sel: null, line: null, ride: null, verdict: '' }); if (!S.run) running(true); if (V.apart > 0) tween('apart', 0, .8);
  if (!E) { card(); apply(); return; } for (const k in fxT) delete fxT[k]; Object.assign(E.fx, REST, ONSET[S.fault.id][1]); for (let j = 0; j < i; j++) for (const [k, to] of X.steps[j].fx || []) E.fx[k] = to; E.beltNew = 1; const got = {}; // finish what came before, then act this one out
  for (const [k, to, d, w] of x.fx || []) { if (got[k] !== undefined && !calm) { const was = got[k]; setTimeout(() => { if (S.fixing && S.step === i && X === FIXES[S.fault?.id]) { E.fx[k] = was; animate(k, to, d, 0); } }, w * 1000); } else animate(k, to, d, w); got[k] = to; }
  if (back && i < X.from) { const p = ONSET[S.fault.id][0]; if (p.sea === 0) S.gap.sea = [0, 4.4]; if (p.oil === 0) S.gap.oil = [0, 5.2]; if (p.supply === 0) S.gap.fuel = [1, 5.4]; }
  if (x.go) { S.start = 1.2; S.rpm = Math.min(S.rpm, 230); } else if (params().eng && S.rpm < 300 && !S.start) S.start = 1; S.puff = x.set?.puff || 0; if (x.inset === 'film') { S.ecc = .985; S.att = 0; } card(); apply(); showCard(); const n = $('#next'); if (n) n.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- the card
const btn = (go, text, c, cls = 'go') => `<button class="${cls}" data-go="${go}" style="--c:${c}">${text}</button>`;
function around(id, l) { // stops before and after, on the line being ridden
  if (l === 'power') { const N = { cyl: ['piston'], piston: ['crank'], crank: ['fly', 'gears', 'belt'], fly: ['gbox'], gbox: ['prop'], prop: [], gears: ['cam'], cam: ['valve'], valve: [], belt: ['alt'], alt: ['bat'], bat: ['start'], start: ['fly'] }; return [Object.keys(N).filter(k => N[k].includes(id)).slice(0, 1), N[id] || []]; }
  const s = LINES[l].stops, i = s.indexOf(id), n = s.length; if (i < 0) return [[], []]; return LINES[l].loop ? [[s[(i + n - 1) % n]], [s[(i + 1) % n]]] : [i ? [s[i - 1]] : [], i < n - 1 ? [s[i + 1]] : []];
}
function card() {
  const el = $('#card'), f = S.fault; let h = '';
  if (S.sel) {
    const s = STOPS[S.sel], l = S.ride, c = col(l), [b, a] = around(S.sel, l), drives = s.turns ? s.turns.filter(x => !a.includes(x)) : [];
    h = `<div class="top"><h2>${cap(s.name)}</h2><button class="x" data-go="close">Close</button></div>` + (S.verdict ? `<p class="verdict">${S.verdict}</p>` : '') +
      `<div class="on">${s.line.map(x => `<span>On the ${btn('line:' + x, LINES[x].name.toLowerCase() + ' line', col(x), '')}</span>`).join('')}${s.drive ? `<span>Turned by the ${btn(`stop:${s.drive}:power`, STOPS[s.drive].name, 'var(--power)', '')}</span>` : ''}</div><p>${s.what}</p>` +
      (s.quit ? `<p><strong>If it goes wrong.</strong> ${s.quit}</p>` : '') + (s.strokes ? `<div class="strokes" id="strokes">${[1, 2, 3].map(k => `<div>cylinder ${k}<b></b></div>`).join('')}</div>` : '') +
      (drives.length ? `<div class="on" style="margin:10px 0 0">Also turns the ${drives.map(x => btn(`stop:${x}`, STOPS[x].name, col(STOPS[x].line[0]), '')).join(' ')}</div>` : '') +
      (s.near !== undefined ? '' : `<div class="ba"><div>${b.length ? '<span>Before it</span>' + b.map(x => btn(`stop:${x}:${l}`, STOPS[x].name, c)).join('') : l === 'air' ? '<span>Before it</span>the open air' : l === 'sea' ? '<span>Before it</span>the ocean' : ''}</div><div>${a.length ? '<span>After it</span>' + a.map(x => btn(`stop:${x}:${l}`, STOPS[x].name, c)).join('') : { air: '<span>After it</span>overboard', sea: '<span>After it</span>overboard, with the exhaust', fuel: '<span>After it</span>burned, out with the exhaust' }[l] || ''}</div></div>`) +
      (s.vid ? `<p class="note">In the videos: ${Player.mention(s.vid)}</p>` : ''); el.style.setProperty('--c', c);
  } else if (S.line) {
    const L = LINES[S.line], only = Object.entries(V_on).every(([k, v]) => v === (k === S.line)), q = ['Starts at', S.line === 'power' ? 'Carried by' : 'Moved by', 'Cleaned by', 'Goes to'];
    h = `<div class="top"><h2>The ${L.name.toLowerCase()} line</h2><button class="x" data-go="close">Close</button></div><p>${L.what}</p><dl class="four">${L.four.map((x, i) => x ? `<div><dt>${i === 0 && S.line === 'air' ? 'Starts' : q[i]}</dt><dd>${i === 3 && !/^(the|round)/.test(x) ? cap(x) : x}</dd></div>` : '').join('')}</dl>
      <div class="ride">${btn(`stop:${L.stops[0]}:${S.line}`, `Start at the ${STOPS[L.stops[0]].name}`, col(S.line))}${S.line in V_on ? btn(only ? 'all' : 'only:' + S.line, only ? 'Show every line' : 'Show only this line', '#59616b') : ''}</div><p class="note">In the videos: ${Player.mention(L.vid)}</p>`; el.style.setProperty('--c', col(S.line));
  } else if (f && S.mystery) {
    h = `<div class="top"><h2>Something just quit</h2></div><p>Check the gauges and look over the side. Then tap the stop you would check first, on the map or on the engine.</p><div class="ride">${btn('reveal', 'Tell me what broke', '#59616b')}${btn('fix', 'Back to normal', '#59616b')}</div>`; el.style.setProperty('--c', 'var(--power)');
  } else if (f && S.fixing) {
    const X = FIXES[f.id], n = X.steps.length, i = S.step, last = i === n - 1; el.style.setProperty('--c', i < X.from ? 'var(--power)' : 'var(--cool)');
    h = `<div class="top"><h2>${i < X.from ? 'Put it right' : 'Watch it settle'}</h2><button class="x" data-go="fix">Back to normal</button></div><p class="where">${f.name}: step ${i + 1} of ${n}</p><ol class="do">${X.steps.slice(0, i + 1).map((x, j) => `<li class="${j === i ? 'cur' : 'done'}${j >= X.from ? ' calm' : ''}" data-n="${j + 1}"><b>${x.h}</b>${j === i ? `<p>${x.w}</p>${last && X.after ? `<p>${X.after}</p>` : ''}` : ''}</li>`).join('')}</ol>
      <div class="ride">${i ? btn('step:' + (i - 1), 'Back', '#59616b') : btn('think', 'Back', '#59616b')}<button class="go main" id="next" data-go="${last ? 'fix' : 'step:' + (i + 1)}" style="--c:${last || i >= X.from - 1 ? 'var(--cool)' : 'var(--power)'}">${last ? 'Done' : i === X.from - 1 ? 'Start the engine' : 'Next step'}</button></div>`;
  } else if (f) {
    h = `<div class="top"><h2>${f.name}</h2><button class="x" data-go="fix">Back to normal</button></div>` + (S.verdict ? `<p class="verdict" style="--c:var(--cool)">${S.verdict}</p>` : '') + `<ol class="steps">${f.steps.map(([t, x]) => `<li data-t="${t}">${x}</li>`).join('')}</ol><div class="think"><h3>How would you put it right?</h3><p>Work it out before you look. What would you do first, and what would you check?</p>${S.hint ? `<p class="hint"><strong>Hint.</strong> ${f.rule}</p>` : ''}<div class="ride">${S.hint ? '' : btn('hint', 'Give me a hint', '#59616b')}${btn('step:0', 'Show me the fix', 'var(--power)', 'go main')}</div></div>`; el.style.setProperty('--c', 'var(--bad)');
  } else {
    h = `<div class="top"><h2>Ride a line, one stop at a time</h2></div><p>Each one starts at the first part and shows you what comes before it and what comes after.</p><div class="ride">${Object.entries(LINES).map(([k, l]) => btn('line:' + k, l.name, col(k))).join('')}</div>`; el.style.setProperty('--c', 'var(--ink)');
  }
  el.innerHTML = h; steps(true);
}
function steps(force) { const f = S.fault; if (f && !S.mystery && !S.fixing && !S.sel && !S.line) document.querySelectorAll('.steps li').forEach(li => li.classList.toggle('now', S.t >= +li.dataset.t)); }
const STROKE = [['pushing down', '#ff9a4d'], ['smoke out', 'var(--exh)'], ['air in', 'var(--air)'], ['squeezing', 'var(--ink)']];
function strokes() { const el = $('#strokes'); if (!el) return; [0, 480, 240].forEach((f, k) => { const i = Math.floor((((E.th - f) % 720 + 720) % 720) / 180), d = el.children[k]; if (d.dataset.i !== '' + i) { d.dataset.i = i; d.lastChild.textContent = STROKE[i][0]; d.style.borderColor = STROKE[i][1]; } }); }

// ---------------------------------------------------------------- controls
function switches() { $('#sw').innerHTML = Object.keys(V_on).map(l => `<button role="switch" aria-checked="${V_on[l]}" data-sw="${l}" id="sw-${l}" style="--c:${col(l)}">${LINES[l].name}</button>`).join(''); }
function faultRow() { $('#faults').innerHTML = `<button class="brk any" data-any id="any">Surprise me</button>` + FAULTS.map(f => `<button class="brk" data-f="${f.id}" id="f-${f.id}" aria-pressed="${S.fault === f && !S.mystery}">${f.name}</button>`).join(''); }
function setSlider(k, v) { V[k] = v; const el = $('#' + k); if (k === 'thr' && !S.run) return; el.value = v * 100; el.style.setProperty('--v', v * 100 + '%'); }
function tween(k, to, d) { if (calm) { setSlider(k, to); return; } tweens[k] = { a: V[k], b: to, t: 0, d }; }
function running(on) { S.run = on; $('#run').textContent = on ? 'Pause' : 'Run'; $('#thrL').textContent = on ? 'Throttle' : 'Turn by hand'; const t = $('#thr'); t.max = on ? 100 : 720; const v = on ? V.thr * 100 : (E ? (E.th % 720 + 720) % 720 : 0); t.value = v; t.style.setProperty('--v', v / t.max * 100 + '%'); S.hand = v; dirty = 3; }
const VIEWS = { engine: { az: -38, el: 17, r: 330, w: 345, x: 6, y: 114, z: -44 }, system: { az: -36, el: 20, r: 580, w: 860, x: 205, y: 20, z: 40 }, boat: { az: -62, el: 9, r: 3600, w: 5700, x: -1420, y: 1500, z: 0 } };
function far(k) { document.querySelectorAll('.far button').forEach(b => b.setAttribute('aria-pressed', b.dataset.far === k)); }
function home(k) { if (E) E.go(VIEWS[k], k === 'boat' ? 2.2 : 1.1); far(k); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-sw],[data-f],[data-any],[data-far],[data-stop],[data-line],#run'); if (!b) return; const d = b.dataset; dirty = 3;
  if (d.go) { const [k, a, l] = d.go.split(':'); if (k === 'stop') select(a, l); if (k === 'line') openLine(a); if (k === 'close') close(); if (k === 'fix') fix(); if (k === 'reveal') { S.mystery = false; card(); faultRow(); apply(); } if (k === 'hint') { S.hint = true; card(); } if (k === 'step') toStep(+a); if (k === 'think') { const f = S.fault; breakIt(f); } if (k === 'only' || k === 'all') { for (const x in V_on) V_on[x] = k === 'all' || x === a; switches(); card(); apply(false); } }
  else if (d.sw) { V_on[d.sw] = !V_on[d.sw]; switches(); $('#sw-' + d.sw).focus(); if (S.line) card(); apply(false); }
  else if (d.f) { const f = FAULTS.find(x => x.id === d.f); S.fault === f && !S.mystery ? fix() : breakIt(f); } else if ('any' in d) { const o = FAULTS.filter(f => f !== S.fault); breakIt(o[Math.floor(Math.random() * o.length)], true); }
  else if (d.far) { S.sel = S.line = S.ride = null; card(); apply(false); if (V.apart > 0) tween('apart', 0, .8); home(d.far); } else if (d.stop) select(d.stop); else if (d.line) openLine(d.line); else running(!S.run);
});
mapEl.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const g = e.target.closest('[data-stop],[data-line]'); if (!g) return; e.preventDefault(); g.dataset.stop ? select(g.dataset.stop) : openLine(g.dataset.line); });
mapEl.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') hover(e.target.closest('[data-stop]')?.dataset.stop || null); }); mapEl.addEventListener('pointerleave', () => hover(null));
for (const k of ['see', 'apart', 'thr']) $('#' + k).addEventListener('input', e => {
  delete tweens[k]; dirty = 3; const v = +e.target.value; e.target.style.setProperty('--v', v / e.target.max * 100 + '%'); if (k === 'thr' && !S.run) { if (E) E.turn(v - S.hand); S.hand = v; return; } V[k] = v / 100;
});
function hover(id) { if (S.hov === id) return; S.hov = id; mapEl.querySelectorAll('.st').forEach(g => g.classList.toggle('hov', g.dataset.stop === id)); if (E) { E.hover = id; dirty = 3; } }

// ---------------------------------------------------------------- the name tag and its leader line
const tag = $('.tag'), lead = $('.lead');
function placeTag() {
  const open = S.fault && !S.mystery && !S.sel && !S.line, step = open && S.fixing ? stepNow() : null, id = S.hov && S.hov !== S.sel ? S.hov : S.sel || (step ? (step.view ? null : step.at) : open ? S.fault.at : null); if (!id || !E) { tag.style.opacity = 0; lead.style.opacity = 0; return; }
  const v = $('.view'), W = v.clientWidth, H = v.clientHeight, [x, y, z] = E.project(E.bad && id === E.bad && S.fault.tagAt || E.anchor(id)), c = open && id === E.bad ? 'var(--bad)' : step && id === step.at ? col(step.line || STOPS[id].line[STOPS[id].line.length - 1]) : col(S.sel === id && S.ride ? S.ride : STOPS[id].line[0]), n = open && id === S.fault.at && E.bad && S.fault.tag || STOPS[id].name; if (tag.textContent !== n) tag.textContent = n; tag.style.color = c;
  const w = tag.offsetWidth, off = z > 1 || x < -20 || y < -20 || x > W + 20 || y > H + 20, side = E.inset ? -1 : x > W * .5 ? 1 : -1, clear = 250 / E.C.r * H / 2 * Math.min(1, W / H * 1.12), lx = clamp(side > 0 ? Math.max(x + 46, W / 2 + clear) : Math.min(x - 46, W / 2 - clear) - w, 12, Math.max(12, W - w - 12)), ly = clamp(y - (y > H * .4 ? 62 : -46), 10, H - 34);
  tag.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`; tag.style.opacity = off ? 0 : 1; lead.style.opacity = off ? 0 : 1; const ex = clamp(x, lx, lx + w), ey = ly + (y > ly + 12 ? 28 : -4); lead.firstElementChild.setAttribute('d', `M${ex.toFixed(1)} ${ey.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`); lead.firstElementChild.style.stroke = c; lead.lastElementChild.setAttribute('cx', x.toFixed(1)); lead.lastElementChild.setAttribute('cy', y.toFixed(1)); lead.lastElementChild.style.fill = c;
}

// ---------------------------------------------------------------- the see-inside window
const PIP = { thermo: 'inside the thermostat', gov: 'inside the governor', film: 'main bearing, seen end on', imp: 'inside the raw water pump' }, pipEl = $('.pip');
function pip(k) { k = k || null; pipEl.hidden = !k; E.inset = k; if (k) $('.pip b').textContent = PIP[k]; }
let said = '';
function pipText() {
  if (!E.inset) { E.shift += (0 - E.shift) * .12; return; } const w = $('.pip i'), r = w.getBoundingClientRect(), c = $('canvas').getBoundingClientRect(); E.insetBox = [r.left - c.left, r.top - c.top, r.width, r.height].map(Math.round); E.shift += (Math.min(r.width * .5, c.width * .16) - E.shift) * .12;
  const P = S.P || FINE, d = S.rpm - 850 - V.thr * 2650, m = { thermo: P.pan ? 'Hot wax, and still shut' : S.op < .05 ? 'Shut: coolant circles inside' : S.dop > .035 ? 'Opening' : S.dop < -.035 ? 'Easing shut' : S.op > .9 ? 'Wide open, dumping heat' : 'Holding steady', gov: S.rpm < 100 ? 'Stopped' : S.start ? 'Cranking: full fuel' : d > 70 ? 'Too fast: less fuel' : d < -70 ? 'Too slow: more fuel' : 'Holding the speed you asked for', film: E.sim.oil < .5 ? 'No oil: metal on metal' : S.ecc > .92 ? 'Resting on the metal' : 'Floating on oil', imp: E.fx.torn > .5 ? 'Torn blades' : S.rpm < 100 ? 'New impeller' : E.sim.wet ? 'Pumping' : 'Dry, waiting for water' }[E.inset];
  if (m !== said) { said = m; $('.pip span').textContent = m; }
}

// ---------------------------------------------------------------- hands on the engine
function hands(cv) {
  const P = new Map(); let moved = 0, t0 = 0, busy = false; const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, touch = () => { dirty = 3; far(null); };
  const pan = (dx, dy) => E.nudge(C => { const k = 2 * C.r / cv.clientHeight, a = C.az * DEG, e = C.el * DEG, R = [-Math.sin(a), 0, Math.cos(a)], U = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)]; ['x', 'y', 'z'].forEach((q, i) => C[q] = clamp(C[q] - R[i] * dx * k + U[i] * dy * k, -4000, 4000)); });
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch { /* already gone */ } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { moved = 0; t0 = e.timeStamp; } hover(null); });
  cv.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && !busy) { busy = true; requestAnimationFrame(() => { busy = false; const h = E.pickAt(...xy(e)); hover(h?.stop || null); cv.style.cursor = h ? 'pointer' : ''; }); } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved < 5) return; touch();
    if (P.size === 1) { if (e.buttons & 2 || e.shiftKey) pan(dx, dy); else E.nudge(C => { C.az += dx * .38; C.el += dy * .3; }); }
    else if (P.size === 2) { const o = [...P.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (a > 1 && b > 1) E.nudge(C => { C.r *= a / b; }); pan(dx / 2, dy / 2); }
    P.set(e.pointerId, [e.clientX, e.clientY]);
  });
  const up = e => { const n = P.size; if (!P.delete(e.pointerId)) return; if (e.type === 'pointerup' && n === 1 && moved < 6 && e.timeStamp - t0 < 500 && e.button === 0) { const h = E.pickAt(...xy(e)); if (h?.stop) select(h.stop, h.line, '3d'); else if (h?.line) openLine(h.line); else if (S.sel || S.line) close(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointerleave', () => hover(null));
  cv.addEventListener('wheel', e => { e.preventDefault(); touch(); E.nudge(C => { C.r *= Math.exp(clamp(e.deltaY, -120, 120) * (e.ctrlKey ? .01 : .0016)); }); }, { passive: false });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key], z = { '+': .88, '=': .88, '-': 1.14, _: 1.14 }[e.key]; if (!k && !z) return; e.preventDefault(); touch(); E.nudge(C => { if (k) { C.az += k[0]; C.el += k[1]; } else C.r *= z; }); });
}

// ---------------------------------------------------------------- addresses: #injection-pump, #oil-line, #belt-snaps, #surprise-me
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-'), PLACE = { 'surprise-me': () => breakIt(FAULTS[Math.floor(Math.random() * FAULTS.length)], true) };
for (const id in STOPS) PLACE[slug(STOPS[id].name)] = () => select(id, null, '3d');
for (const l in LINES) PLACE[slug(LINES[l].name) + '-line'] = () => { openLine(l); showCard(); };
for (const f of FAULTS) PLACE[slug(f.name)] = () => breakIt(f);
function goTo(name) { const go = PLACE[name]; if (!go) return false; go(); return true; }
const fromAddress = () => goTo(location.hash.slice(1));
addEventListener('hashchange', fromAddress); document.addEventListener('goto', e => goTo(e.detail));
document.addEventListener('player', e => { hold = e.detail; }); // the engine waits while a video plays

// ---------------------------------------------------------------- start
switches(); faultRow(); card(); paintMap(); gauges(); if (calm) running(false);
let last = 0, slow = 0, frames = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
function frame(dt) {
  for (const k in tweens) { const w = tweens[k]; w.t += dt / w.d; setSlider(k, lerp(w.a, w.b, ramp(0, 1, w.t))); dirty = 3; if (w.t >= 1) delete tweens[k]; }
  E.see = V.see; E.apart = V.apart; E.throttle = V.thr; if (S.run) { E.turn(simulate(dt)); gauges(); steps(); flowMap(); if (S.fault && !S.mystery) { const k = isBad(); if (k !== S.badNow) { S.badNow = k; E.bad = k && (!S.fixing || S.fault.id === 'shut') ? S.fault.at : null; E.badColor(!!E.bad); paintMap(); } } moveParts(dt); } pipText();
  const m = E.step(dt); strokes(); if (S.run || m || dirty > 0) { E.draw(); placeTag(); dirty--; }
}
function tick(now) { requestAnimationFrame(tick); if (hold) return; const dt = Math.min(.05, (now - last) / 1000); last = now; frame(dt); if (S.run && dt > 0) { slow += dt; if (++frames === 40) { if (slow / 40 > .034 && dpr > .8) { dpr *= .8; size(); } slow = frames = 0; } } }
function size() { const v = $('.view'); if (E && v.clientWidth && v.clientHeight) { E.resize(v.clientWidth, v.clientHeight, dpr); dirty = 3; } }
const TOTAL = 2484680;
document.addEventListener('DOMContentLoaded', async () => {
  try {
    if (!window.THREE) await new Promise(r => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = s.onerror = r; document.head.append(s); });
    if (!window.THREE) throw new Error('three.js did not load');
    const e = await makeEngine($('canvas'), n => { $('.load b').style.width = Math.min(100, n / TOTAL * 100) + '%'; }); E = e; E.shift = 0; size(); const ro = new ResizeObserver(size); ro.observe($('.view')); hands($('canvas')); $('.load').remove(); running(S.run); if (V.see === 0) setTimeout(() => { if (V.see === 0 && !S.mystery) tween('see', .5, 2); }, 900); if (!fromAddress()) apply(!!(S.sel || S.line)); requestAnimationFrame(t => { last = t; tick(t); });
  } catch (err) { console.error(err); $('.load').innerHTML = '<span>The 3D engine could not load here. Reload the page, or open it in an up-to-date browser. The map and the part descriptions still work.</span>'; fromAddress(); }
});
window.engine3d = { get E() { return E; }, S, V, VIEWS, FIXES, select, openLine, breakIt, toStep, close, fix, tween, frame, hold: v => { hold = v; }, FAULTS, PLACE, goTo };
}
