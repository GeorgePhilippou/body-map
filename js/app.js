{
const $ = s => document.querySelector(s), fig = $('#fig'), content = $('#content'), tools = $('#tools');
const NS = 'http://www.w3.org/2000/svg';
const store = { get: k => { try { return localStorage.getItem('bodymap-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('bodymap-' + k, v); } catch {} } };
const kids = id => Object.keys(NERVES).filter(k => NERVES[k].p === id);
const under = id => [id, ...kids(id).flatMap(under)];
const line = id => id ? [...line(NERVES[id].p), id] : [];
const key = id => id === 'body' ? 'nervous-system' : id === 'musculo' ? 'musculocutaneous' : id === 'lfcn' ? 'lateral-cutaneous-thigh' : id;
const byKey = Object.fromEntries(Object.keys(NERVES).map(id => [key(id), id]));
const link = (id, text) => `<a href="#${key(id)}">${text || NERVES[id].name}</a>`;
const colour = (id, i) => ({ C: ['#8fd3cb', '#5fb8ae'], T: ['#f7dc8a', '#eec158'], L: ['#f2a98c', '#e58563'], S: ['#c4b5ea', '#a793d8'] })[id[0]][i % 2];
let home = null, relabel = null; // the whole picture's box, and what puts the labels back after zooming
let view = '', sel = 'body', lvl = null, joint = 'elbow', turn = 'flexion', dir = 1, back = false, clin = store.get('level') === 'clin', flow = '', bones = store.get('bones') !== '0', vb = null, rear = null, tween = 0, playing = 0;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const testList = id => TESTS[id] ? `<h2>${id.startsWith('levels') ? 'How levels are tested' : 'How it’s tested'}</h2><ul class="kids vids">${TESTS[id].map(([t, d, v, ch]) => `<li><a href="https://www.youtube.com/watch?v=${v}" target="_blank" rel="noopener"><svg viewBox="0 0 34 24" aria-hidden="true"><rect width="34" height="24" rx="6"/><path d="M14 7l9 5-9 5z"/></svg><b>${t}</b><em>${d}</em><span>YouTube, ${ch}</span></a></li>`).join('')}</ul><p class="small">Demonstrations for clinicians and students. These tests should be done by someone trained.</p>` : '';

/* ---------- looking closer (zoom.js) ---------- */
let drag = false; // the limb is being dragged
const Zoom = makeZoom({ fig, stage: $('#stage'), home: () => home, busy: () => drag || null,
  redraw: () => { if (view === 'movement') return drawMove(); cancelAnimationFrame(tween); vb = Zoom.box(home); fig.setAttribute('viewBox', vb.join(' ')); relabel?.(); },
  free: t => !t.closest?.('.lab,#grab,.z') && !(view === 'nerves' && t.closest?.('[data-id]')),
  focus: () => { if (view !== 'movement') return null; if (!turn) { const c = fig.querySelector('.piv'); return c && [+c.getAttribute('cx'), +c.getAttribute('cy')]; } const p = Turn.points(joint, turn); return [0, 1].map(i => p.reduce((a, q) => a + q[i], 0) / p.length); } }); // the + button heads for the muscles or the joint

/* ---------- drawing ---------- */
const both = s => `<g>${s}</g><g transform="scale(-1,1)">${s}</g>`;
const HEAD = ['cerebrum', 'cerebellum', 'brainstem'], AUTO = ['autonomic', 'sympathetic', 'parasympathetic', 'enteric'];
const d = p => 'M' + p.map(q => q.join()).join('L');
const isRear = () => rear ?? under('sacral').includes(sel); // the sciatic side is best seen from behind
const scene = () => sel === 'brain' || HEAD.includes(sel) ? 'side' : isRear() ? 'back' : 'front';
function nerveSVG(view) {
  const brain = ['brainstem', ...(view === 'back' ? ['cerebrum', 'cerebellum'] : ['cerebellum', 'cerebrum'])].map(id => `<g data-id="${id}" class="organ">${plate(view[0] + '-' + id)}</g>`).join('');
  if (view === 'side') return `<g class="ghost">${plate('m-skin-trunk')}</g><g class="faint">${plate('m-trunk')}</g>` + brain;
  const order = ['enteric', 'thoracic', 'cord', 'cervical', 'sympathetic', 'parasympathetic', ...Object.keys(NPATHS)], ids = [...new Set(order)].filter(i => !(view === 'back' && ['cranial', 'enteric'].includes(i)));
  return `<g class="ghost">${plate('skin-' + view[0])}</g><g id="bones">${plate('bone-' + view[0])}</g>` + brain + ids.map(id => {
    const B = NPATHS[id], wrap = id === 'enteric' ? s => s : both;
    const line = (c, k) => B.map(([n, w, p]) => `<path class="${c}" d="${d(p)}" stroke-width="${w + k}"/>`).join('');
    const dots = id === 'sympathetic' ? Array.from({ length: 20 }, (_, i) => `<circle class="gang" cx="${i > 14 ? 11 - (i - 14) * .7 : 8 + i * .27}" cy="${150 + i * 14}" r="2"/>`).join('') : '';
    const main = B.filter(b => b[1] >= 1.1), all = B.map(b => d(b[2])).join('');
    return `<g data-id="${id}" class="nv${id === 'cord' ? ' cns' : ''}">${wrap(line('nc', .9) + line('n', 0) + dots + `<g class="sigs gone">${main.map(([, w, p]) => `<path class="sig" d="${d(p)}" stroke-width="${Math.max(1.3, w * .6)}"/>`).join('')}</g><path class="hit" d="${all}"/>`)}</g>`;
  }).join('');
}

const FULL = [-205, 0, 410, 884], ROOMY = [-262, 0, 524, 884], full = () => fig.clientWidth / fig.clientHeight < .8 ? ROOMY : FULL; // side room for labels on a tall, narrow stage
function fit([x, y, w, h], right = 0) { // expand a box to the stage's shape
  const W = fig.clientWidth || 600, H = fig.clientHeight || 800, a = W / H;
  w += right; if (view !== 'movement' || MF.on) h *= H / (H - (view === 'movement' && W < 500 ? 78 : 70)); // clear of the strip or buttons
  let nw = Math.max(w, h * a), nh = nw / a;
  return [x + w / 2 - nw / 2, y + h / 2 - nh / 2, nw, nh];
}
function show(whole, done) {
  cancelAnimationFrame(tween); if (!vb || home?.join() !== whole.join()) Zoom.reset();
  home = whole; relabel = done; const to = Zoom.box(whole);
  const from = vb; const set = v => { vb = v; fig.setAttribute('viewBox', v.map(n => n.toFixed(2)).join(' ')); };
  if (!from || calm) { set(to); done(); return; }
  const t0 = performance.now();
  const step = t => { const k = Math.min(1, Math.max(0, (t - t0) / 450)), e = 1 - (1 - k) ** 3; set(from.map((v, i) => v + (to[i] - v) * e)); k < 1 ? tween = requestAnimationFrame(step) : done(); };
  tween = requestAnimationFrame(step);
}
function boxOf(ids) {
  let a = [1e4, 1e4, -1e4, -1e4];
  const mid = ids.every(i => ['cord', 'enteric', 'sympathetic', 'parasympathetic', 'cranial', 'cervical'].includes(i) || !NPATHS[i]);
  ids.forEach(i => NPATHS[i]?.forEach(b => b[2].forEach(([x, y]) => { a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; if (mid) a[0] = Math.min(a[0], -x); })));
  return a;
}
/* Labels stand in a column on one or both sides, each joined to its part by a thin line.
   l = { x, y, text, h (what it highlights), go (page it opens) } */
const shown = (x, y) => x > vb[0] && x < vb[0] + vb[2] && y > vb[1] && y < vb[1] + vb[3]; // still in the picture when zoomed in
function labels(list, { left, both: two } = {}) {
  fig.querySelector('#labs')?.remove();
  const g = document.createElementNS(NS, 'g'); g.id = 'labs'; fig.append(g);
  const px = vb[2] / fig.clientWidth, small = fig.clientWidth < 500, fs = (small ? 14.5 : 16) * px, h = 26 * px, m = (small ? 10 : 18) * px, tools = 66 * px;
  list = list.filter(l => shown(l.x, l.y) || two && !l.one && shown(-l.x, l.y)).sort((a, b) => a.y - b.y).map((l, i, all) => ({ ...l, left: two ? i % 2 === (small && all[0].go === 'cranial' ? 0 : 1) : l.left ?? !!left }));
  if (two) list.forEach(l => { if (l.left && !l.one) l.x = -l.x; });
  for (const side of [true, false]) {
    const L = list.filter(l => l.left === side); if (!L.length) continue;
    const top = vb[1] + (side && small ? m : 62 * px) + h / 2, end = vb[1] + vb[3] - m - tools - h / 2, pitch = Math.min(h + (small ? 12 : 16) * px, L.length > 1 ? (end - top) / (L.length - 1) : 1e9);
    // sit as close to its own part as the spacing allows
    const run = []; L.forEach((l, i) => { run.push({ s: l.y - i * pitch, n: 1 }); while (run.length > 1 && run.at(-2).s / run.at(-2).n > run.at(-1).s / run.at(-1).n) { const b = run.pop(); run.at(-1).s += b.s; run.at(-1).n += b.n; } });
    let i = 0; run.forEach(r => { for (let k = 0; k < r.n; k++, i++) L[i].ly = Math.min(Math.max(r.s / r.n + i * pitch, top + i * pitch), end - (L.length - 1 - i) * pitch); });
  }
  // swap any two labels whose lines would cross
  const edge = l => l.left ? vb[0] + 120 * px : vb[0] + vb[2] - 120 * px, side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  for (let n = 0; n < 6; n++) list.forEach((a, i) => list.forEach((b, j) => { if (j <= i || a.left !== b.left) return; const p = [a.x, a.y], q = [edge(a), a.ly], r = [b.x, b.y], s = [edge(b), b.ly]; if (side(p, q, r) !== side(p, q, s) && side(r, s, p) !== side(r, s, q)) [a.ly, b.ly] = [b.ly, a.ly]; }));
  list.forEach(l => {
    const e = document.createElementNS(NS, 'g'); e.setAttribute('class', 'lab'); e.setAttribute('data-h', l.h || ''); e.setAttribute('tabindex', '0'); e.setAttribute('role', l.go ? 'link' : 'button'); e.setAttribute('aria-label', l.text);
    e.innerHTML = `<path class="halo" stroke-width="${3.6 * px}"/><path stroke-width="${1.2 * px}"/><circle cx="${l.x}" cy="${l.y}" r="${3 * px}" stroke-width="${1.2 * px}"/><rect height="${h}" rx="${5 * px}"/><text font-size="${fs}" stroke-width="${4 * px}"></text>`;
    g.append(e);
    const t = e.querySelector('text'), r = e.querySelector('rect'); t.textContent = l.text;
    const w = t.getComputedTextLength() + 14 * px, x = l.left ? vb[0] + m - 7 * px : vb[0] + vb[2] - m - w + 7 * px, x1 = l.left ? x + w : x, el = (l.left ? 1 : -1) * 12 * px;
    r.setAttribute('x', x); r.setAttribute('y', l.ly - h / 2); r.setAttribute('width', w);
    t.setAttribute('x', x + 7 * px); t.setAttribute('y', l.ly + fs * .34);
    e.querySelectorAll('path').forEach(p => p.setAttribute('d', `M${l.x},${l.y}L${x1 + el},${l.ly}H${x1}`));
    if (l.go) e.addEventListener('click', () => location.hash = l.go);
  });
  if (hot) light(hot);
}

/* ---------- pointing at things ---------- */
/* One key names a part everywhere: n:nerve, z:level, m:muscle, f:force. Labels, drawing and text links all use it. */
let hot = '', pinned = '';
function light(k) {
  hot = k; const [t, v] = [k[0], k.slice(2)], ids = t === 'n' && NERVES[v] ? under(v) : [];
  const has = e => t === 'n' ? ids.includes(e.dataset.id) : e.dataset.h === k;
  const parts = [...fig.querySelectorAll('[data-id],.z,.fa,.lev,.hit[data-h]')], any = !!k && parts.some(has);
  fig.classList.toggle('hov', any);
  parts.forEach(e => e.classList.toggle('hot', any && has(e)));
  [...fig.querySelectorAll('.lab'), ...tools.querySelectorAll('[data-h]')].forEach(e => e.classList.toggle('hot', any && e.dataset.h === k));
  const m = t === 'm' && view === 'movement' ? v : ''; if (turn) { fig.classList.toggle('hov', !!m || any); Turn.setHot(m, fig); }
}
const keyOf = e => {
  const g = e.closest?.('[data-h],[data-id]'); if (g) return g.dataset.h || 'n:' + g.dataset.id;
  const a = e.closest?.('#content a[href^="#"],#content .kids [data-m]'); if (!a) return '';
  if (view === 'movement') return a.dataset.m ? 'm:' + a.dataset.m : '';
  const h = a.getAttribute('href').slice(1), l = LEVELS.find(q => q.key === h); return l ? 'z:' + l.id : byKey[h] ? 'n:' + byKey[h] : '';
};
for (const box of [fig, content, tools]) {
  box.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && !drag) { const k = keyOf(e.target); if (k !== hot) light(k || pinned); } });
  box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') light(pinned); });
  box.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) light(keyOf(e.target)); });
  box.addEventListener('focusout', () => light(pinned));
}
fig.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.lab')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
// tapping a muscle or force, which has no page of its own, keeps it lit until it is tapped again
for (const box of [fig, tools]) box.addEventListener('click', e => { if (view !== 'movement') return; const k = keyOf(e.target); pinned = k && k !== pinned ? k : ''; light(pinned); });

function drawNerves() {
  const sc = scene();
  if (fig.dataset.mode !== 'nerves-' + sc) { Paint.clear(); fig.innerHTML = nerveSVG(sc); fig.dataset.mode = 'nerves-' + sc; vb = null;
    fig.querySelectorAll('[data-id]').forEach(g => g.addEventListener('click', () => location.hash = key(g.dataset.id))); }
  $('#bones')?.classList.toggle('gone', !bones); fig.classList.toggle('bare', !bones && sc !== 'side');
  const on = under(sel), isAuto = on.some(i => AUTO.includes(i)) && sel !== 'peripheral' && sel !== 'body';
  const up = line(sel).filter(i => i !== sel); // plexus and trunk feeding the selected nerve stay visible
  fig.querySelectorAll('[data-id]').forEach(g => {
    const id = g.dataset.id, hit = sel !== 'body' && sel !== 'brain' && on.includes(id), feed = up.includes(id) || sel === 'brain' || (id === 'cord' && !on.includes('cord'));
    g.classList.toggle('on', hit);
    g.classList.toggle('gone', AUTO.includes(id) && !isAuto || HEAD.includes(id) && sc !== 'side' && !hit && sel !== 'body' && !isAuto);
    g.classList.toggle('dim', sel !== 'body' && !hit && !feed);
    g.querySelectorAll('.sigs').forEach(s => { s.classList.toggle('gone', !flow || !(hit || feed || sel === 'body')); s.querySelectorAll('.sig').forEach(p => p.classList.toggle('up', flow === 'up')); });
  });
  const ch = kids(sel), show1 = sc === 'side' ? (sel === 'brain' ? HEAD : [sel]) : (ch.length ? ch : [sel]).filter(i => SPOTS[i]), wide = ['body', 'peripheral', 'central'].includes(sel);
  let box = full(), right = 0;
  if (sc === 'side') { box = [-66, 4, 132, 150]; right = 34; }
  else if (!wide) {
    const ids = [...on, ...(NERVES[sel].p === 'brachial' ? ['brachial'] : [])].filter(i => NPATHS[i]), b = boxOf(ids), pad = 26;
    box = [b[0] - pad, b[1] - pad, b[2] - b[0] + 2 * pad, b[3] - b[1] + 2 * pad];
    if (box[3] < 150) { box[1] -= (150 - box[3]) / 2; box[3] = 150; }
    right = Math.max(40, Math.min(130, box[3] * .28));
  }
  show(fit(box, right), () => labels(show1.map(i => { const [x, y] = sc === 'side' ? SIDE[i] : spot(i); return { x, y, text: NERVES[i].short || NERVES[i].name.replace(/ (nerves?|plexus)$/, ch.length > 1 && sel !== 'peripheral' ? '' : ' $1'), go: key(i), h: 'n:' + i, one: i === 'cord' || i === 'enteric' }; }), { both: wide }));
}

function drawLevels() {
  const v = back ? 'back' : 'front', set = ZONES[v], mode = 'levels-' + v;
  if (fig.dataset.mode !== mode) {
    fig.dataset.mode = mode; vb = null; Paint.clear();
    fig.innerHTML = plate('skin-' + v[0]) + LEVELS.map((l, i) => set[l.id] ? `<g class="z" data-l="${l.id}" data-h="z:${l.id}"><title>${l.id}: ${l.skin}</title><path d="${set[l.id][0]}" fill="${colour(l.id, i)}"/></g>` : '').join('') + plate('shade-' + v[0], 'shade');
    fig.querySelectorAll('.z').forEach(z => z.addEventListener('click', () => location.hash = LEVELS.find(l => l.id === z.dataset.l).key));
  }
  fig.querySelectorAll('.z').forEach(z => z.classList.toggle('dim', !!lvl && z.dataset.l !== lvl.id));
  const ids = lvl ? (set[lvl.id] ? [lvl.id] : []) : back ? ['C2', 'C3', 'C4', 'T4', 'T10', 'L2', 'L5', 'S1', 'S2', 'S3'] : ['C4', 'C5', 'T4', 'C6', 'T10', 'T1', 'C8', 'L2', 'L3', 'L4', 'L5'], extra = lvl || back ? [] : [{ x: 18, y: 74, text: 'Face: cranial nerve V', go: 'cranial' }];
  show(fit(full()), () => labels(ids.map(id => ({ x: set[id][1], y: set[id][2], text: id, h: 'z:' + id, go: LEVELS.find(l => l.id === id).key })).concat(extra), { both: !lvl }));
}

const cur = () => turn ? { ...TURNS[joint][turn], name: PARTS.find(p => p[0] === joint)[1] } : JOINTS[joint];
// the forward-and-back angle is shared with the Forces page
const angle = () => turn ? Turn.ang[Turn.key(joint, turn)] : Move.ang[joint], put = v => { if (turn) Turn.ang[Turn.key(joint, turn)] = v; if (!turn || turn === 'flexion' && JOINTS[joint]) Move.ang[joint] = v; if (!turn) Turn.ang[Turn.key(joint, 'flexion')] = v; };
function drawTurn() {
  const k = 'turn-' + Turn.key(joint, turn), T = TURNS[joint][turn], W = fig.clientWidth || 600, H = fig.clientHeight || 800, small = W < 500;
  if (fig.dataset.mode !== k) { fig.dataset.mode = k; vb = null; Zoom.reset(); pinned = hot = ''; fig.classList.remove('hov', 'bare'); fig.innerHTML = ''; Paint.clear(); }
  // a small screen has room to name only the muscles that are pulling; a larger one names them all
  const names = Object.keys(SHEETS[Turn.key(joint, turn)].m), sets = small ? [T.pos.on, T.neg.on] : [names], fs = small ? 14.5 : 16;
  const P = Turn.plan(joint, turn, W, H, sets, Object.fromEntries(names.map(n => [n, widthOf(n, fs) + 14]))), now = small && dir < 0 ? 1 : 0;
  home = P.vb; vb = Zoom.box(home); fig.setAttribute('viewBox', vb.join(' ')); cancelAnimationFrame(tween);
  const key = tools.querySelector('.key'); if (key) key.hidden = small; // no "not pulling" labels to explain
  steady(Turn.draw(fig, joint, turn, dir).filter(l => P.slots[now][l.name]).map(l => { const { left, slot, x } = P.slots[now][l.name]; return { ...l, left, slot, col: x }; }), k + now + W + 'x' + H + vb.map(n => n.toFixed(1)), vb[2] / W, fs);
  Turn.fine(fig, joint, turn, Zoom.cam.z, () => view === 'movement' && turn && drawTurn());
}
const pen = document.createElement('canvas').getContext('2d'), widthOf = (t, fs) => { pen.font = `600 ${fs}px ${getComputedStyle(document.body).fontFamily}`; return pen.measureText(t).width; };
/* Labels that keep their place: only the end of the line that touches the muscle moves.
   list: { name, on, x, y: the point on the muscle, left, slot, col: side, height and column in pixels, from Turn.plan } */
function steady(list, id, px, fs) {
  let g = fig.querySelector('#labs');
  if (g?.dataset.id !== id) {
    g?.remove(); g = document.createElementNS(NS, 'g'); g.id = 'labs'; g.dataset.id = id; fig.append(g);
    for (const l of list) {
      const e = document.createElementNS(NS, 'g'), w = (widthOf(l.name, fs) + 14) * px, x = vb[0] + l.col * px - (l.left ? w : 0), y = vb[1] + l.slot * px; e.setAttribute('class', 'lab'); e.dataset.h = 'm:' + l.name; e.setAttribute('tabindex', '0'); e.setAttribute('role', 'button');
      e.innerHTML = `<path class="halo" stroke-width="${3.6 * px}"/><path stroke-width="${1.2 * px}"/><circle r="${3.4 * px}" stroke-width="${1.2 * px}"/><rect x="${x}" y="${y - 13 * px}" width="${w}" height="${26 * px}" rx="${5 * px}"/><text x="${x + 7 * px}" y="${y + fs * .34 * px}" font-size="${fs * px}" stroke-width="${4 * px}"></text>`;
      e.querySelector('text').textContent = l.name; e.dataset.end = [l.left ? x + w : x, (l.left ? 8 : -8) * px, y]; g.append(e);
    }
    if (hot) light(hot);
  }
  list.forEach((l, i) => {
    const e = g.children[i], [x, el, y] = e.dataset.end.split(',').map(Number); e.classList.toggle('off', !l.on); e.classList.toggle('gone', !shown(l.x, l.y)); e.setAttribute('aria-label', l.name + (l.on ? ', pulling' : ', not pulling'));
    e.querySelectorAll('path').forEach(p => p.setAttribute('d', `M${l.x},${l.y}L${x + el},${y}H${x}`)); const c = e.querySelector('circle'); c.setAttribute('cx', l.x); c.setAttribute('cy', l.y);
  });
}
const MF = Move.F, squatting = () => !!JOINTS[joint] && Move.sq(JOINTS[joint].limb), modeKey = () => (squatting() ? 'squat-' : 'forces-') + joint;
const r2 = n => n < 10 ? Math.round(n) : n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10, kg = n => n / 9.81;
const say = n => clin ? `${r2(n)} N` : `${kg(n) < 10 ? Math.round(kg(n)) : r2(kg(n))} kg`;
{ const s = (() => { try { return JSON.parse(store.get('size')); } catch { return null; } })(); if (s?.mass >= 40 && s.mass <= 140) MF.mass = s.mass; if (s?.height >= 1.4 && s.height <= 2.1) MF.height = s.height; }
function drawMove() {
  if (turn) return drawTurn();
  if (fig.dataset.mode !== modeKey()) { fig.dataset.mode = modeKey(); vb = null; Zoom.reset(); pinned = hot = ''; fig.classList.remove('hov', 'bare'); }
  if (!vb) home = fit(Move.box(joint));
  vb = Zoom.box(home); fig.setAttribute('viewBox', vb.join(' '));
  cancelAnimationFrame(tween); MF.k = Zoom.cam.z ** -.8; Move.draw(fig, joint, dir); Move.paint(vb); forceKey();
}
// The figures sit in a strip under the drawing, in the colours of the arrows, so nothing moves about or covers the limb.
function forceKey() {
  const r = Move.forces(joint), s = squatting(), v = { load: r.out ? say(r.out.force) : 'none', lever: r.out ? `${Math.round(r.out.arm * 100)} cm` : 'none', pull: say(r.pull), joint: say(r.joint) };
  if (!tools.querySelector('.fkey')) tools.innerHTML = `<div class="fkey">${[['load', s ? 'Floor push' : 'Weight', 'w'], ['lever', 'Leverage', 'w dash'], ['pull', 'Muscle pull', 'm'], ['joint', 'Joint force', 'j']].map(([k, t, c]) => `<div tabindex="0" role="button" data-k="${k}" data-h="f:${k === 'load' && s ? 'floor' : k}"><i class="${c}"></i><span>${t}</span><b></b></div>`).join('')}</div>`;
  tools.querySelectorAll('[data-k]').forEach(e => e.lastChild.textContent = v[e.dataset.k]);
}

/* ---------- panel ---------- */
const row = (t, d) => d ? `<div><dt>${t}</dt><dd>${d}</dd></div>` : '';
function nervePanel() {
  const n = NERVES[sel], ch = kids(sel), path = line(sel).slice(0, -1), sib = n.p ? kids(n.p) : [], i = sib.indexOf(sel);
  const cl = n.clin || '';
  return `<div class="crumb">${path.map(p => link(p, NERVES[p].short || NERVES[p].name)).join('<span>/</span>')}</div><h1>${n.name}</h1>
  ${n.roots ? `<div class="roots">${clin ? '' : 'Comes from '}${n.roots}</div>` : ''}
  <p class="lead">${clin && cl ? cl : n.plain}</p>
  ${sel === 'body' ? '<p>Tap a nerve on the body, or start here:</p>' : ''}
  ${clin && (n.motor || n.sensory) ? `<dl>${row('Motor', n.motor)}${row('Sensory', n.sensory)}${row('Course', n.course)}</dl>` : ''}
  ${n.table ? `<dl>${n.table.map(([a, b]) => row(a, b)).join('')}</dl>` : ''}
  ${ch.length ? `${sel === 'body' ? '' : `<h2>${sel === 'peripheral' ? 'Main groups' : 'Breaks down into'}</h2>`}<ul class="kids">${ch.map(c => `<li><a href="#${key(c)}"><b>${NERVES[c].name}</b><span>${NERVES[c].roots || (kids(c).length ? kids(c).length + ' parts' : '')}</span></a></li>`).join('')}</ul>` : ''}
  ${testList(sel)}
  ${n.issue ? `<div class="note"><h2>${clin ? 'Clinical relevance' : 'Good to know'}</h2><p>${n.issue}</p></div>` : ''}
  ${clin && n.test ? `<div class="note"><h2>Quick check</h2><p>${n.test}</p></div>` : ''}
  ${sib.length > 1 ? `<div class="pick" style="margin-top:22px">${sib.map((s, k) => k === i ? '' : link(s, NERVES[s].short || NERVES[s].name.replace(/ nerves?$/, ''))).join('')}</div>` : ''}`;
}
function levelPanel() {
  const grid = `<div class="lv">${['C', 'T', 'L', 'S'].map(r => `<span>${{ C: 'Neck', T: 'Mid back', L: 'Lower back', S: 'Sacrum' }[r]}</span><div>${LEVELS.map((l, i) => l.id[0] === r ? `<a href="#${l.key}" style="background:${colour(l.id, i)}" ${l === lvl ? 'aria-current="true"' : ''}>${l.id}</a>` : '').join('')}</div>`).join('')}</div>`;
  if (!lvl) return `<h1>Spinal levels</h1><p class="lead">${clin ? 'Each root has a typical skin area (dermatome), movement (myotome) and, for some, a tendon reflex. Combine all three to localise a level.' : 'Each nerve leaving the spine looks after its own strip of skin and helps with certain movements. That is why a problem in the neck or back can be felt in a hand or foot.'}</p>${grid}<p>Pick a level, or tap the coloured body.</p>`;
  return `<h1>${lvl.id}: ${lvl.skin.toLowerCase()}</h1><p class="lead">${lvl.region}</p><dl>${row(clin ? 'Dermatome' : 'You feel it', lvl.skin)}${clin ? row('Key point', lvl.point) : ''}${row(clin ? 'Myotome' : 'It helps with', lvl.move)}${row('Reflex', lvl.reflex || (clin ? 'None routinely tested' : ''))}</dl>
  ${lvl.id[0] === 'S' && lvl.id > 'S1' ? '<div class="note"><h2>Act on this one</h2><p>New numbness around the genitals or back passage, or new bladder or bowel trouble, needs emergency care the same day.</p></div>' : ''}
  ${/^(C|T1$)/.test(lvl.id) && lvl.id > 'C4' ? testList('levels-arm') : lvl.id[0] === 'L' || /^S[12]$/.test(lvl.id) ? testList('levels-leg') : ''}<h2>All levels</h2>
  ${grid}<p>${clin ? 'Published dermatome maps differ and adjacent roots overlap, so single-root loss is often patchy. Myotomes shown are the usual screening movements; every movement has more than one root.' : 'Neighbouring strips overlap, so real symptoms rarely follow the edges exactly.'}</p>`;
}
function movePanel() {
  const J = cur(), D = dir > 0 ? J.pos : J.neg, a = angle(), does = D.does;
  if (MF.on) return forcePanel();
  const muscles = `<ul class="kids">${D.muscles.map(([m, r, id, nm, role, fig]) => { const inner = `<b>${m}</b><span>${nm}${clin ? ', ' + r : /nerve|branch|plexus/i.test(nm) ? '' : ' nerve'}</span>${role ? `<em>${role}</em>` : ''}`, k = !MF.on && SHEETS[Turn.key(joint, turn)].m[fig || m] ? ` data-m="${fig || m}"` : ''; return `<li>${id ? `<a href="#${key(id)}"${k}>${inner}</a>` : `<div${k}>${inner}</div>`}</li>`; }).join('')}</ul>`;
  return `<h1>${J.name} movement</h1>${picker()}${planes()}
  <div class="deg"><span id="deg"></span><small id="degname"></small></div>
  <input id="angle" type="range" min="${J.min}" max="${J.max}" value="${a}" aria-label="${J.name} angle in degrees">
  <div class="ends"><span>${J.min ? `${J.neg.name} ${-J.min}°` : turn === 'abduction' ? 'Arm at the side' : 'Straight'}</span><span>${J.pos.name} ${J.max}°</span></div>
  <div class="pick" role="group" aria-label="Direction"><button type="button" id="d-pos" aria-pressed="${dir > 0}">${clin ? J.pos.name : J.pos.plain}</button><button type="button" id="d-neg" aria-pressed="${dir < 0}">${clin ? J.neg.name : J.neg.plain}</button></div>
  <div class="speed" role="group" aria-label="Speed of the movement"><span>Speed</span><div class="seg">${Object.keys(PACE).map(k => `<button type="button" data-pace="${k}" aria-pressed="${k === pace}">${k}</button>`).join('')}</div></div>
  <div id="does"><h2>${D.name}</h2><p class="lead">${does}</p></div>
  <h2>${clin ? 'Main muscles and their nerves' : 'What does the pulling'}</h2>${muscles}
  <div class="note"><h2>Good to know</h2><p>${J.note}</p></div>
  <p>${clin ? 'Muscles listed act concentrically against resistance. Under gravity, the same group often controls the opposite movement eccentrically. Ranges are commonly quoted adult values and vary with age, sex and method.' : 'Muscles only pull, so they work in pairs: as one side shortens, the other lengthens. Your own range may be more or less than shown.'}</p>`;
}
const picker = () => `${JOINTS[joint] ? `<div class="tabs"><a href="#move-${joint}" ${MF.on ? '' : 'aria-current="true"'}>Muscles</a><a href="#forces-${joint}" ${MF.on ? 'aria-current="true"' : ''}>Forces</a></div>` : ''}
  <div class="pick joints">${PARTS.map(([k, name]) => `<a href="#${MF.on && JOINTS[k] ? MF.squat && JOINTS[k].limb === 'leg' ? 'squat' : 'forces' : 'move'}-${k}" ${k === joint ? 'aria-current="true"' : ''}>${name}</a>`).join('')}</div>`;
// every movement this joint can make
const planes = () => `<div class="planes" role="group" aria-label="Movements">${Object.entries(TURNS[joint]).map(([k, t]) => `<a href="#move-${joint}${k === 'flexion' ? '' : '-' + k}" ${k === turn ? 'aria-current="true"' : ''}><b>${clin ? t.clin : t.tab}</b><span>${clin ? t.tab : t.clin}</span></a>`).join('')}</div>`;
const GROUP = { shoulder: { 1: ['front of the shoulder', 'Shoulder flexors'], '-1': ['back of the shoulder and side of the back', 'Shoulder extensors'] }, elbow: { 1: ['front of the upper arm (biceps side)', 'Elbow flexors'], '-1': ['back of the upper arm (triceps)', 'Elbow extensors'] }, wrist: { 1: ['palm side of the forearm', 'Wrist flexors'], '-1': ['back of the forearm', 'Wrist extensors'] },
  hip: { 1: ['front of the hip', 'Hip flexors'], '-1': ['buttock and hamstrings', 'Hip extensors'] }, knee: { 1: ['back of the thigh (hamstrings)', 'Knee flexors'], '-1': ['front of the thigh (quadriceps)', 'Knee extensors'] }, ankle: { 1: ['shin muscles', 'Dorsiflexors'], '-1': ['calf', 'Plantarflexors'] } };
function forcePanel() {
  const J = JOINTS[joint], s = squatting(), lk = Move.loadKey(J.limb), L = { arm: ['Weight in the hand', 20], leg: [joint === 'ankle' ? 'Weight on the foot' : 'Weight at the ankle', 20], squat: ['Barbell on the shoulders', 120] }[lk];
  return `<h1>${s ? `${J.name} in a squat` : `${J.name} forces`}</h1>${picker()}
  ${J.limb === 'leg' ? `<div class="pick sub"><a href="#forces-${joint}" ${s ? '' : 'aria-current="true"'}>Leg in the air</a><a href="#squat-${joint}" ${s ? 'aria-current="true"' : ''}>Standing squat</a></div>` : ''}
  <div class="ctl"><label for="angle">${s ? 'Knee bend' : clin ? 'Joint angle' : `${J.name} position`}</label><output><b id="deg"></b> <span id="degname"></span></output><input id="angle" type="range" min="${s ? 20 : J.min}" max="${s ? 100 : J.max}" value="${s ? MF.depth : Move.ang[joint]}"></div>
  <div class="ctl"><label for="load">${L[0]}</label><output><b id="loadv"></b></output><input id="load" type="range" min="0" max="${L[1]}" step="${s ? 5 : 1}" value="${MF.load[lk]}"></div>
  <div id="out"></div>
  <details><summary>Body size: <span id="sizev"></span></summary>
  <div class="ctl"><label for="mass">Body weight</label><output><b id="massv"></b></output><input id="mass" type="range" min="40" max="140" value="${MF.mass}"></div>
  <div class="ctl"><label for="height">Height</label><output><b id="heightv"></b></output><input id="height" type="range" min="140" max="210" value="${Math.round(MF.height * 100)}"></div></details>
  <details><summary>How this is worked out</summary>
  <p>It treats the limb as a set of levers seen from the side, held still. ${s ? 'It starts at 20° because, standing straighter than that, ligaments hold the knee more than muscle does. Weight is shared equally between two feet, and the trunk leans just enough to keep balance over the midfoot. ' : ''}One muscle group does all the work, so if muscles on both sides tighten, or you move quickly, real forces are higher. Figures are estimates for comparing positions and loads, not measurements of a person${clin ? ', and shouldn’t be used to set loading limits' : ''}.</p>
  <p>Body segments: Winter, <i>Biomechanics and Motor Control of Human Movement</i>. Muscle leverage, read from published curves: <a href="https://www.hs.mh.tum.de/fileadmin/w00bbr/nd/pdf/ChenFranklin_2025_AnnBioEng.pdf" target="_blank" rel="noopener">Chen and Franklin 2025</a> (hip, knee, ankle), <a href="https://pubmed.ncbi.nlm.nih.gov/10828324/" target="_blank" rel="noopener">Murray 2000</a> (elbow peak) and <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6284439/table/joa12903-tbl-0002" target="_blank" rel="noopener">a shoulder review</a>. Wrist leverage, and how the elbow and shoulder change with angle, are approximate.</p></details>`;
}
function forceOut() {
  const J = JOINTS[joint], s = squatting(), r = Move.forces(joint), load = MF.load[Move.loadKey(J.limb)], g = GROUP[joint][r.dir], bw = MF.mass * 9.81, big = Math.max(r.out?.arm || 0, r.limb.arm, r.lever), pts = Move.sweep(joint), top = pts.reduce((a, b) => b.pull > a.pull ? b : a), now = s ? MF.depth : Move.ang[joint];
  const bar = (t, v, c) => `<div class="bar"><span>${t}</span><i><u class="${c}" style="width:${Math.max(1, v / big * 100)}%"></u></i><b>${(v * 100).toFixed(v < .1 ? 1 : 0)} cm</b></div>`;
  const idle = r.pull < 5, ratio = load && !s ? r.pull / (load * 9.81) : 0;
  const W = Math.max(260, content.clientWidth), H = 150, lo = pts[0].v, hi = pts.at(-1).v, X = v => 6 + (v - lo) / (hi - lo) * (W - 12), Y = p => H - 26 - p / (top.pull || 1) * (H - 60);
  const seg = d => { let o = '', pen = false; pts.forEach(p => { if (p.dir === d) { o += (pen ? 'L' : 'M') + X(p.v).toFixed(1) + ',' + Y(p.pull).toFixed(1); pen = true; } else pen = false; }); return o; }, two = new Set(pts.filter(p => p.pull > 5).map(p => p.dir)).size > 1;
  $('#out').innerHTML = `<p class="lead">${idle ? 'Balanced. Hardly any muscle is needed in this position.' : clin ? `${g[1]} need about <b>${r2(r.pull)} N</b> to hold this position${ratio > 1.5 ? `, ${ratio.toFixed(ratio < 10 ? 1 : 0)} times the external load` : ''}.` : `To hold still here, the ${g[0]} pulls with about <b>${say(r.pull)}</b> of force${ratio > 1.5 ? `, around ${Math.round(ratio)} times the weight itself` : ''}.`}</p>
  <h2>${clin ? 'Moment arms' : 'Why it takes that much: leverage'}</h2>
  ${r.out ? bar(s ? 'Floor push' : 'Weight', r.out.arm, 'w') : bar('Limb’s own weight', r.limb.arm, 'w')}${bar('Muscle', r.lever, 'm')}
  <p class="small">${clin ? 'Perpendicular distance from the joint centre to each line of action.' : 'Distance from the joint. Like a seesaw, whichever sits closer has to pull harder. Muscles attach close in, trading strength for speed and reach.'}</p>
  <dl>${clin ? row('Joint moment', `${Math.abs(r.moment).toFixed(0)} N·m`) : ''}${row(clin ? 'Joint reaction force' : 'Force through the joint', `${say(r.joint)}${clin ? `, ${(r.joint / bw).toFixed(1)} × body weight` : r.joint > bw * .5 ? `, about ${(r.joint / bw).toFixed(1)} times body weight` : ''}`)}${r.cap > 20 ? row(clin ? 'Patellofemoral force' : 'Kneecap pressed on by', `${say(r.cap)}${clin ? `, ${(r.cap / bw).toFixed(1)} × body weight` : ''}`) : ''}${s ? row(clin ? 'Trunk lean' : 'Body leans forward', Math.round(Move.pose().lean) + '°') : ''}</dl>
  <h2>Muscle pull through the range</h2><svg class="chart" height="${H}" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Muscle pull peaks at ${say(top.pull)} at ${Math.round(top.v)} degrees">
  <path class="ax" d="M6,${H - 26}H${W - 6}"/><path class="ln" d="${seg(-1)}"/><path class="ln ${two ? 'alt' : ''}" d="${seg(1)}"/><path class="nowl" d="M${X(now)},14V${H - 26}"/><circle class="nowc" cx="${X(now)}" cy="${Y(r.pull)}" r="6"/>
  <text x="6" y="${H - 6}">${Math.round(lo)}°</text><text x="${W - 6}" y="${H - 6}" text-anchor="end">${Math.round(hi)}°</text><text x="${Math.max(80, Math.min(W - 80, X(top.v)))}" y="${Y(top.pull) - 10}" text-anchor="middle">Hardest: ${say(top.pull)} at ${Math.round(top.v)}°</text></svg>
  ${two ? `<p class="small">Solid line: ${GROUP[joint][-1][clin ? 1 : 0].toLowerCase()}. Dashed line: ${GROUP[joint][1][clin ? 1 : 0].toLowerCase()}.</p>` : ''}`;
  $('#loadv').textContent = load + ' kg'; $('#massv').textContent = MF.mass + ' kg'; $('#heightv').textContent = Math.round(MF.height * 100) + ' cm'; $('#sizev').textContent = `${MF.mass} kg, ${Math.round(MF.height * 100)} cm`;
}
function readout() {
  if (squatting()) { if ($('#deg')) { $('#deg').textContent = Math.round(MF.depth) + '°'; $('#degname').textContent = ''; $('#angle').value = MF.depth; } return; }
  const J = cur(), a = angle(); if (!$('#deg')) return;
  $('#deg').textContent = Math.abs(a) + '°'; $('#degname').textContent = a > 0 ? J.pos.name.toLowerCase() : a < 0 ? J.neg.name.toLowerCase() : 'neutral'; $('#angle').value = a;
}
function setAngle(v) {
  if (MF.on) { if (squatting()) MF.depth = v; else put(v); readout(); forceOut(); drawMove(); return; }
  const old = angle(); if (v === old) return;
  put(v); const d = v > old ? 1 : -1;
  if (d !== dir) { dir = d; const f = document.activeElement?.id; refreshMove(); if (f) document.getElementById(f)?.focus(); } else readout();
  drawMove();
}
function refreshMove() { // rebuild text without replacing the slider that is being dragged
  const t = document.createElement('div'); t.innerHTML = movePanel(); const old = content.querySelector('.kids'), nu = t.querySelector('.kids');
  if (old) old.replaceWith(nu); $('#does').replaceWith(t.querySelector('#does')); $('#d-pos').setAttribute('aria-pressed', dir > 0); $('#d-neg').setAttribute('aria-pressed', dir < 0); readout();
}
// milliseconds for each degree, so that a long movement takes longer than a short one
const PACE = { Slow: 58, Medium: 26, Fast: 11 }; let pace = PACE[store.get('pace')] ? store.get('pace') : 'Medium';
function sweep(d) {
  cancelAnimationFrame(playing); const J = cur(), id = joint + turn, from = angle(), to = d > 0 ? J.max : J.min; dir = d; refreshMove(); drawMove();
  if (calm) { put(to); readout(); drawMove(); return; }
  let last = performance.now(), run = 0; const far = Math.abs(to - from);
  const step = t => { if (joint + turn !== id || view !== 'movement') return; run += Math.max(0, t - last) / (400 + far * PACE[pace]); last = Math.max(t, last); const k = Math.min(1, run), e = k * k * (3 - 2 * k); // changing the speed part-way takes effect at once
    put(k === 1 ? to : Math.round((from + (to - from) * e) * 10) / 10); drawMove(); $('#deg').textContent = Math.round(Math.abs(angle())) + '°'; $('#angle').value = angle(); k < 1 ? playing = requestAnimationFrame(step) : readout(); };
  playing = requestAnimationFrame(step);
}

/* ---------- tools on the stage ---------- */
function drawTools() {
  if (view === 'nerves') {
    tools.innerHTML = `<div class="seg" role="group" aria-label="Show signals"><span>Signals</span><button type="button" data-f="down" aria-pressed="${flow === 'down'}">${clin ? 'Motor' : 'Movement'}</button><button type="button" data-f="up" aria-pressed="${flow === 'up'}">${clin ? 'Sensory' : 'Feeling'}</button></div>` + (scene() === 'side' ? '' : `<div class="seg" role="group" aria-label="Side of body"><button type="button" data-r="0" aria-pressed="${!isRear()}">Front</button><button type="button" data-r="1" aria-pressed="${isRear()}">Back</button></div><button type="button" class="btn" id="bonebtn" aria-pressed="${bones}"><span class="long">${bones ? 'Hide' : 'Show'} bones</span><span class="short">Bones</span></button>`);
    if (scene() === 'side') { tools.innerHTML = ''; return; }
    tools.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { rear = b.dataset.r === '1'; drawTools(); drawNerves(); });
    tools.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { flow = flow === b.dataset.f ? '' : b.dataset.f; drawTools(); drawNerves(); });
    $('#bonebtn').onclick = () => { bones = !bones; store.set('bones', bones ? 1 : 0); drawTools(); drawNerves(); };
  } else if (view === 'levels') {
    tools.innerHTML = `<div class="seg" role="group" aria-label="Side of body"><button type="button" aria-pressed="${!back}">Front</button><button type="button" aria-pressed="${back}">Back</button></div>`;
    tools.querySelectorAll('button').forEach((b, i) => b.onclick = () => { back = !!i; if (lvl && !ZONES[back ? 'back' : 'front'][lvl.id]) { location.hash = 'levels'; } drawTools(); drawLevels(); });
  } else tools.innerHTML = MF.on ? '' : '<div class="key"><i></i>Pulling<i class="off"></i>Not pulling</div>';
}

/* ---------- routing ---------- */
function render() {
  document.querySelectorAll('nav a').forEach(a => a.dataset.v === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#lvl-plain').setAttribute('aria-pressed', !clin); $('#lvl-clin').setAttribute('aria-pressed', clin);
  content.innerHTML = view === 'nerves' ? nervePanel() : view === 'levels' ? levelPanel() : movePanel();
  if (view === 'movement') {
    readout();
    $('#angle').oninput = e => { cancelAnimationFrame(playing); setAngle(+e.target.value); };
    if (MF.on) {
      forceOut();
      $('#load').oninput = e => { MF.load[Move.loadKey(JOINTS[joint].limb)] = +e.target.value; forceOut(); drawMove(); };
      const size = () => { MF.mass = +$('#mass').value; MF.height = $('#height').value / 100; store.set('size', JSON.stringify({ mass: MF.mass, height: MF.height })); forceOut(); drawMove(); };
      $('#mass').oninput = size; $('#height').oninput = size;
    } else {
    $('#d-pos').onclick = () => sweep(1); $('#d-neg').onclick = () => sweep(-1);
    content.querySelectorAll('[data-pace]').forEach(b => b.onclick = () => { pace = b.dataset.pace; store.set('pace', pace); content.querySelectorAll('[data-pace]').forEach(o => o.setAttribute('aria-pressed', o === b)); }); }
  }
  drawTools(); draw();
}
const draw = () => view === 'nerves' ? drawNerves() : view === 'levels' ? drawLevels() : drawMove();
function route() {
  const h = location.hash.slice(1), was = view; cancelAnimationFrame(playing);
  const L = LEVELS.find(l => l.key === h), mj = h.match(/^(move|forces|squat)-(\w+)(?:-(\w+))?$/), j = mj && (JOINTS[mj[2]] || mj[1] === 'move' && TURNS[mj[2]]) ? mj[2] : '', tn = j && mj[1] === 'move' ? TURNS[j]?.[mj[3]] ? mj[3] : 'flexion' : '';
  if (j) { MF.on = mj[1] !== 'move'; MF.squat = mj[1] === 'squat' && JOINTS[j].limb === 'leg'; if (joint !== j || turn !== tn) dir = 1; turn = tn; if (MF.on) Move.rest(j); }
  if (L) { view = 'levels'; lvl = L; if (!ZONES[back ? 'back' : 'front'][L.id]) back = !back; }
  else if (h === 'levels') { view = 'levels'; lvl = null; }
  else if (j || h === 'movement') { view = 'movement'; if (j) joint = j; }
  else { view = 'nerves'; const n = byKey[h] || 'body'; if (n !== sel) rear = null; sel = n; }
  hot = pinned = ''; fig.classList.remove('hov');
  render(); if (was) scrollTo(0, 0);
}
addEventListener('hashchange', route);

$('#lvl-plain').onclick = () => { clin = false; store.set('level', 'plain'); render(); };
$('#lvl-clin').onclick = () => { clin = true; store.set('level', 'clin'); render(); };

const pt = e => { const r = fig.getBoundingClientRect(); return [vb[0] + (e.clientX - r.left) / r.width * vb[2], vb[1] + (e.clientY - r.top) / r.height * vb[3]]; };
fig.addEventListener('pointerdown', e => { if (e.isPrimary && view === 'movement' && e.target.id === 'grab') { drag = true; cancelAnimationFrame(playing); fig.setPointerCapture(e.pointerId); e.preventDefault(); } });
fig.addEventListener('pointermove', e => { if (drag) setAngle(turn ? Turn.aim(joint, turn, ...pt(e)) : Move.aim(joint, ...pt(e))); });
for (const n of ['pointerup', 'pointercancel']) fig.addEventListener(n, () => drag = false);
fig.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });

/* search */
const INDEX = [
  ...Object.entries(NERVES).map(([id, n]) => ({ t: n.name, s: n.roots || n.short || '', k: key(id), all: [n.plain, n.clin, n.motor, n.sensory, n.issue, n.test, ...(TESTS[id] || []).map(t => t[0]), ...(n.table || []).flat()].join(' ') })),
  ...LEVELS.map(l => ({ t: `${l.id} level`, s: l.skin, k: l.key, all: [l.skin, l.move, l.reflex].join(' ') })),
  { t: 'Standing squat forces', s: 'Hip, knee and ankle load', k: 'squat-knee', all: 'barbell squat kneecap patellofemoral quadriceps' },
  ...Object.entries(TURNS).flatMap(([k, T]) => Object.entries(T).map(([n, j]) => { const name = PARTS.find(p => p[0] === k)[1]; return { t: `${name}: ${j.tab.toLowerCase()}`, s: j.clin, k: n === 'flexion' ? 'move-' + k : `move-${k}-${n}`, all: [name, 'movement lateral side flexion spine trunk'.split(' ').filter(w => k === 'back' || k === 'neck' || w === 'movement').join(' '), ...[j.pos, j.neg].flatMap(d => [d.name, d.plain, ...d.muscles.map(m => m[0])])].join(' ') }; })),
  ...Object.entries(JOINTS).map(([k, j]) => ({ t: `${j.name} forces`, s: 'Leverage, muscle pull and joint load', k: 'forces-' + k, all: 'force load leverage weight' }))];
const box = $('#search'), hits = $('#hits');
box.addEventListener('input', () => {
  const words = box.value.toLowerCase().split(/\s+/).filter(Boolean); hits.hidden = !words.length; if (!words.length) return;
  const found = INDEX.map(x => ({ x, n: words.every(w => (x.t + ' ' + x.s + ' ' + x.all).toLowerCase().includes(w)) ? 1 + words.filter(w => x.t.toLowerCase().includes(w)).length * 3 + words.filter(w => x.s.toLowerCase().includes(w)).length : 0 })).filter(r => r.n).sort((a, b) => b.n - a.n).slice(0, 7);
  hits.innerHTML = found.length ? found.map(({ x }) => `<a href="#${x.k}">${x.t}<small>${x.s}</small></a>`).join('') : '<p>Nothing found. Try a body part, such as “thumb” or “calf”.</p>';
});
const shut = () => { hits.hidden = true; box.value = ''; };
hits.addEventListener('click', e => { if (e.target.closest('a')) setTimeout(shut); });
box.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); if (e.key === 'Enter') { const a = hits.querySelector('a'); if (a && !hits.hidden) { location.hash = a.getAttribute('href'); shut(); box.blur(); } } });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#find')) hits.hidden = true; });

let size = ''; const ro = new ResizeObserver(() => { const s = fig.clientWidth + 'x' + fig.clientHeight; if (s !== size) { size = s; vb = null; draw(); } });
route(); ro.observe(fig);
document.fonts?.ready.then(() => draw());
}
