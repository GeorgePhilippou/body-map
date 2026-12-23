/* Side-view limb with simple forward kinematics. Exposes Move.draw(svg, joint) and Move.angles. */
const Move = (() => {
  const R = Math.PI / 180, ang = Object.fromEntries(Object.entries(JOINTS).map(([k, j]) => [k, j.start]));
  // joint centres and resting directions, measured on the model (img/ and js/plates.js share these units)
  const REST = { arm: { j: [[-13, 176], [-17.5, 318], [7.5, 443.5]], a: [-1.8, 11.3, 16] }, leg: { j: [[-2.5, 437], [-16, 641.5], [-20.5, 831]], a: [-3.8, -1.4, 90] } };
  const LEN = { arm: [142, 128, 78], leg: [205, 189.5, 84] };
  const unit = a => [Math.sin(a * R), Math.cos(a * R)];
  const F = { on: false, squat: false, depth: 60, mass: 70, height: 1.75, load: { arm: 5, leg: 3, squat: 0 } }; // Forces mode
  const sq = limb => F.on && F.squat && limb === 'leg', loadKey = limb => sq(limb) ? 'squat' : limb;
  const pose = () => Forces.squat(F.depth, F.mass, F.height, F.load.squat);
  // absolute direction of each segment: 0 = straight down, positive = forward
  const dirs = limb => limb === 'arm' ? [ang.shoulder, ang.shoulder + ang.elbow, ang.shoulder + ang.elbow + ang.wrist]
    : [ang.hip, ang.hip - ang.knee, ang.hip - ang.knee + 90 + ang.ankle];
  const chain = limb => {
    const s = sq(limb) && pose(), a = s ? s.a : dirs(limb), p = [[0, 0]];
    if (s) { // feet stay put, hips move
      const u = unit(a[0]), v = unit(a[1]); p[0] = [30 - u[0] * LEN.leg[0] - v[0] * LEN.leg[1], 345 - u[1] * LEN.leg[0] - v[1] * LEN.leg[1]];
    } a.forEach((d, i) => { const u = unit(d); p.push([p[i][0] + u[0] * LEN[limb][i], p[i][1] + u[1] * LEN[limb][i]]); }); return { a, p, lean: s ? s.lean : 0, squat: s || null }; };
  const f = p => p.map(v => v.toFixed(1)).join(',');
  // muscles: name, joint, side (1 = works when the angle increases). Their lines are in MUSCLES.
  const M = {
    arm: [['Middle deltoid', '', 0], ['Latissimus dorsi', 'shoulder', -1], ['Brachialis', 'elbow', 1], ['Triceps', 'elbow', -1], ['Biceps', 'elbow', 1], ['Posterior deltoid', 'shoulder', -1], ['Anterior deltoid', 'shoulder', 1], ['Wrist flexors', 'wrist', 1], ['Wrist extensors', 'wrist', -1]],
    leg: [['Iliopsoas', 'hip', 1], ['Hamstrings', 'knee', 1], ['Quadriceps', 'knee', -1], ['Gluteus maximus', 'hip', -1], ['Calf', 'ankle', -1], ['Tibialis anterior', 'ankle', 1]]
  };
  const NAMED = { shoulder: { 1: 'Anterior deltoid', '-1': 'Posterior deltoid' }, elbow: { 1: 'Biceps', '-1': 'Triceps' }, wrist: { 1: 'Wrist flexors', '-1': 'Wrist extensors' }, hip: { 1: 'Iliopsoas', '-1': 'Gluteus maximus' }, knee: { 1: 'Hamstrings', '-1': 'Quadriceps' }, ankle: { 1: 'Tibialis anterior', '-1': 'Calf' } };
  const turn = ([x, y], [cx, cy], [px, py], deg) => { const c = Math.cos(deg * R), s = Math.sin(deg * R), dx = x - cx, dy = y - cy; return [px + dx * c - dy * s, py + dx * s + dy * c]; };
  // the line of the patellar tendon: about 20 degrees in front of the shin when straight, in line with it near 90 degrees of bend
  const tendon = C => C.a[1] + 180 - (20 - .22 * (C.a[0] - C.a[1]));
  const TUB = [1, 665], CAP = [3, 645]; // where that tendon starts on the shin, and the kneecap at rest
  // move a point of the resting model with the bone it belongs to
  function rig(limb, seg, pt, C) {
    const Q = REST[limb];
    if (seg < 0) return turn(pt, Q.j[0], C.p[0], C.lean);
    if (seg === 3) { const t = rig(limb, 1, TUB, C), u = unit(tendon(C)), l = Math.hypot(CAP[0] - TUB[0], CAP[1] - TUB[1]); return turn(pt, CAP, [t[0] + u[0] * l, t[1] + u[1] * l], -(C.a[1] - Q.a[1]) - (C.a[0] - C.a[1]) * .35); }
    return turn(pt, Q.j[seg], C.p[seg], -(C.a[seg] - Q.a[seg]));
  }
  const angleOf = (id, C) => C.squat ? C.squat.joints[id] : ang[id];
  // Line of pull on the far bone: from the insertion to the last point held by the near bone.
  // At the elbow the muscle lifts clear of the joint as it bends, so aim at the belly instead.
  function pullDir(id, dir, C) {
    const limb = JOINTS[id].limb, L = MUSCLES[NAMED[id][dir]], z = L.at(-1), far = id === 'elbow' ? 90 : 0, J = REST[limb].j[1], y = L.findLast(q => q[0] !== z[0] && Math.hypot(q[1] - J[0], q[2] - J[1]) > far), a = rig(limb, z[0], z.slice(1, 3), C);
    if (id === 'knee' && dir < 0) return { a: rig(limb, 1, TUB, C), u: unit(tendon(C)) };
    const b = rig(limb, y[0], y.slice(1, 3), C), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { a, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
  }
  // smooth line through points, n samples per span
  const curve = (P, n) => { const o = [], at = i => P[Math.max(0, Math.min(P.length - 1, i))]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n || (k === n && i === P.length - 2); k++) { const t = k / n, [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; o.push(b.map((_, d) => .5 * (2 * b[d] + (c[d] - a[d]) * t + (2 * a[d] - 5 * b[d] + 4 * c[d] - e[d]) * t * t + (3 * b[d] - a[d] - 3 * c[d] + e[d]) * t * t * t))); } return o; };
  const normals = L => L.map((_, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const length = L => L.reduce((s, q, i) => i ? s + Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) : 0, 0);
  // bend an image along a line of [bone, x, y, half width]
  function strip(img, limb, line, C, bulge) {
    const ext = (p, q, k = 5) => { const l = Math.hypot(p[1] - q[1], p[2] - q[2]) || 1; return [p[0], p[1] + (p[1] - q[1]) / l * k, p[2] + (p[2] - q[2]) / l * k, p[3]]; };
    line = [ext(line[0], line[1]), ...line, ext(line.at(-1), line.at(-2))];
    const r = curve(line.map(q => q.slice(1)), 5), w = curve(line.map(q => rig(limb, q[0], q.slice(1, 3), C)), 5), nr = normals(r), nw = normals(w), B = PLATES[img], tri = [];
    const k = bulge ? Math.max(.85, Math.min(1.3, Math.sqrt(length(r) / length(w)))) : 1;
    r.forEach((q, i) => { for (const s of [-1, 1]) tri.push(w[i][0] + nw[i][0] * s * q[2] * k, w[i][1] + nw[i][1] * s * q[2] * k, (q[0] + nr[i][0] * s * q[2] - B[0]) / B[2], (q[1] + nr[i][1] * s * q[2] - B[1]) / B[3]); });
    return { img, tri, mid: w };
  }
  function solid(img, limb, seg, C, top = 0) { const [x, y, w, h] = PLATES[img], y0 = Math.max(y, top); return { img, tri: [[x, y0], [x + w, y0], [x, y + h], [x + w, y + h]].flatMap(q => [...rig(limb, seg, q, C), (q[0] - x) / w, (q[1] - y) / h]) }; }
  const SKIN = {
    arm: [[0, -20, 150, 44], [0, -21, 176, 44], [0, -22, 230, 42], [0, -23, 285, 32], [1, -19, 345, 32], [1, -10, 380, 30], [1, 3, 420, 22], [1, 8, 436, 20], [2, 13, 455, 20], [2, 25, 485, 26], [2, 45, 524, 22]],
    leg: [[0, -8, 383, 66], [0, -9, 437, 76], [0, -9, 500, 60], [0, -8, 560, 50], [0, -9, 605, 42], [1, -18, 680, 46], [1, -24, 720, 46], [1, -27, 770, 38], [1, -28, 815, 34], [1, -28, 838, 34]]
  };
  const skinOf = (limb, C) => [strip('m-skin-' + limb, limb, SKIN[limb], C), ...(limb === 'leg' ? [solid('m-skin-leg', limb, 2, C, 814)] : [])];
  const bonesOf = (limb, C) => (limb === 'arm' ? [['humerus', 0], ['forearm', 1], ['hand', 2]] : [['femur', 0], ['shin', 1], ['foot', 2], ['patella', 3]]).map(([n, i]) => solid('m-' + n, limb, i, C));
  let scene = null, hot = '';
  function paint(vb) { // colour the muscles for the current joint, or for the part being pointed at
    if (vb) scene.vb = vb; if (!scene?.vb) return;
    const { skins, bones, mus, forces: fo } = scene;
    Paint.draw(scene.vb, skins, [...bones.map(b => ({ ...b, a: hot && !hot.startsWith('Bone') ? .55 : 1 })), ...mus.map(m => hot ? { ...m, a: m.name === hot ? 1 : .13, tint: m.name === hot ? [1, .35, .2, .22] : null } : m.on ? { ...m, a: 1, tint: [.95, .2, .1, .14] } : m.mine ? { ...m, a: fo ? .5 : .92, tint: [.95, .8, .74, .5] } : { ...m, a: .3, tint: [.9, .78, .72, .35] })], .34);
  }
  const setHot = n => { if (n === hot) return; hot = n; if (scene) paint(); };
  function forces(id, C = chain(JOINTS[id].limb), angle) {
    const limb = JOINTS[id].limb, pull = dir => pullDir(id, dir, C).u;
    return Forces.solve({ joint: id, a: C.a, angle: angle ?? angleOf(id, C), mass: F.mass, height: F.height, load: F.load[loadKey(limb)], squat: C.squat, pull });
  }
  // muscle pull at each angle, everything else held as it is
  function sweep(id) {
    const J = JOINTS[id], s = sq(J.limb), keep = s ? F.depth : ang[id], out = [], lo = s ? 20 : J.min, hi = s ? 100 : J.max; // below about 20 degrees of squat, ligaments rather than muscle hold the knee
    for (let i = 0; i <= 60; i++) { const v = lo + (hi - lo) * i / 60; if (s) F.depth = v; else ang[id] = v; const r = forces(id); out.push({ v, pull: r.pull, dir: r.dir }); }
    if (s) F.depth = keep; else ang[id] = keep;
    return out;
  }
  function draw(svg, id, dir) {
    const J = JOINTS[id], limb = J.limb, C = chain(limb), arm = limb === 'arm', ji = (arm ? ['shoulder', 'elbow', 'wrist'] : ['hip', 'knee', 'ankle']).indexOf(id);
    const res = F.on ? forces(id, C) : null; if (res) dir = res.dir;
    let s = C.squat ? `<path class="floor" d="M-190,384H230"/>` : '';
    const skins = [solid('m-skin-trunk', limb, -1, C)], bones = [solid('m-trunk', limb, -1, C)];
    if (C.squat) { // arms: on the bar with a load, held out in front without one
      const sh = rig('leg', -1, REST.arm.j[0], C), a = F.load.squat ? [2 - C.lean, 140 - C.lean, 146 - C.lean] : [78, 88, 90], p = [sh]; a.forEach((d, i) => { const u = unit(d); p.push([p[i][0] + u[0] * LEN.arm[i], p[i][1] + u[1] * LEN.arm[i]]); });
      const A = { a, p, lean: C.lean }; skins.push(...skinOf('arm', A)); bones.push(...bonesOf('arm', A).map(b => ({ ...b, a: .5 })));
    }
    skins.push(...skinOf(limb, C)); bones.push(...bonesOf(limb, C));
    const labels = [], mus = M[limb].map(([name, joint, side]) => {
      const on = joint === id && side === dir, mine = joint === id, m = { ...strip('m-' + name.toLowerCase().replace(/ /g, '-'), limb, MUSCLES[name], C, true), name, on, mine };
      const c = m.mid, mid = c[Math.round(c.length * .5)];
      s += `<path class="hit" data-h="m:${name}" d="M${c.map(f).join('L')}" ${Paint.ok ? '' : `style="stroke:${on ? '#c23b2a' : '#d9a59a'}"`}/>`;
      if (!res && mine && name !== 'Brachialis' && !(name === 'Latissimus dorsi')) labels.push({ name, on, x: mid[0], y: mid[1] });
      return m;
    });
    scene = { skins, bones, mus: mus.sort((p, q) => p.on - q.on || p.mine - q.mine), forces: !!res, vb: null };
    if (res) { s += forceArt(res, C, id, ji, labels); }
    // available range + drag handle
    const base = ang[id], sign = id === 'knee' ? -1 : 1, d0 = C.a[ji] - sign * base, rad = 58, o = C.p[ji];
    const ray = (v, r = rad) => { const u = unit(d0 + sign * v); return [o[0] + u[0] * r, o[1] + u[1] * r]; };
    const arc = (a, b) => { let d = ''; const N = 40; for (let i = 0; i <= N; i++) d += (i ? 'L' : 'M') + f(ray(a + (b - a) * i / N)); return d; };
    const e = C.p[ji + 1];
    if (res) s += `<circle class="piv" cx="${o[0]}" cy="${o[1]}" r="6"/>` + (C.squat ? '' : `<circle id="grab" class="grab ring" cx="${e[0]}" cy="${e[1]}" r="19"/>`);
    else s += `<path d="${arc(J.min, J.max)}" class="arc"/><path d="${arc(0, base)}" class="arc now"/><circle class="piv" cx="${o[0]}" cy="${o[1]}" r="6"/><circle id="grab" class="grab" cx="${e[0]}" cy="${e[1]}" r="15"/>`;
    svg.innerHTML = s;
    return labels;
  }
  function arrow(x, y, u, n, cls, key) { // from (x, y) along u
    const X = x + u[0] * n, Y = y + u[1] * n, h = 13, b = [X - u[0] * h, Y - u[1] * h];
    return `<g class="fa ${cls}" data-h="f:${key}"><path d="M${f([x, y])}L${f(b)}"/><path class="hd" d="M${f([X, Y])}L${f([b[0] - u[1] * 7, b[1] + u[0] * 7])}L${f([b[0] + u[1] * 7, b[1] - u[0] * 7])}Z"/></g>`;
  }
  function forceArt(r, C, id, ji, labels) {
    const limb = JOINTS[id].limb, o = C.p[ji], load = F.load[loadKey(limb)], big = Math.max(r.pull, r.joint, r.out?.force || 0, 1), size = n => Math.max(24, 125 * n / big);
    const { a, u } = pullDir(id, r.dir, C);
    let s = '', edge = 0;
    // the weight, drawn where it is held
    let q = null;
    if (C.squat) { q = [C.p[2][0] + 36, 384]; if (load) { const t = rig(limb, -1, [-46, 152], C); s += `<circle class="iron" cx="${t[0]}" cy="${t[1]}" r="${22 + load / 5}"/><circle class="hub" cx="${t[0]}" cy="${t[1]}" r="5"/>`; } }
    else if (load) { const [i, t] = r.spot; q = [C.p[i][0] + (C.p[i + 1][0] - C.p[i][0]) * t, C.p[i][1] + (C.p[i + 1][1] - C.p[i][1]) * t]; const w = edge = 12 + Math.sqrt(load) * 2.6; s += `<circle class="iron" cx="${q[0]}" cy="${q[1]}" r="${w}"/><circle class="hub" cx="${q[0]}" cy="${q[1]}" r="4"/>`; }
    if (q && r.out && Math.abs(q[0] - o[0]) > 6) { // leverage: sideways distance from joint to the line of the weight
      s += `<path class="lev" data-h="f:lever" d="M${f([o[0], o[1]])}H${q[0].toFixed(1)}M${f([q[0], o[1]])}V${q[1].toFixed(1)}"/>`;
      labels.push({ kind: 'lever', x: (o[0] + q[0]) / 2, y: o[1] });
    }
    if (q && r.out) { s += arrow(q[0], q[1] + edge, [0, C.squat ? -1 : 1], size(r.out.force) + 6, 'w', C.squat ? 'floor' : 'load'); labels.push({ kind: C.squat ? 'floor' : 'load', x: q[0], y: q[1] + (C.squat ? -14 : edge + 10) }); }
    if (r.pull > 5) { s += arrow(a[0], a[1], u, size(r.pull), 'm', 'pull'); labels.push({ kind: 'pull', x: a[0] + u[0] * 18, y: a[1] + u[1] * 18 }); }
    if (r.joint > 5) { const v = [r.jointVec[0] / r.joint, r.jointVec[1] / r.joint], n = size(r.joint); s += arrow(o[0] - v[0] * n, o[1] - v[1] * n, v, n, 'j', 'joint'); labels.push({ kind: 'joint', x: o[0] - v[0] * n * .6, y: o[1] - v[1] * n * .6 }); }
    return s;
  }
  // angle the pointer asks for, nearest to the current one
  function aim(id, x, y) {
    const J = JOINTS[id], C = chain(J.limb), ji = (J.limb === 'arm' ? ['shoulder', 'elbow', 'wrist'] : ['hip', 'knee', 'ankle']).indexOf(id), sign = id === 'knee' ? -1 : 1;
    const want = Math.atan2(x - C.p[ji][0], y - C.p[ji][1]) / R; let d = (want - C.a[ji]) * sign; d = ((d + 540) % 360 + 360) % 360 - 180;
    return Math.max(J.min, Math.min(J.max, Math.round(ang[id] + d)));
  }
  // box that holds the limb through this joint's whole range
  function box(id) {
    if (sq(JOINTS[id].limb)) return [-215, -485, 520, 880];
    const J = JOINTS[id], keep = ang[id]; let b = J.limb === 'arm' ? [-60, -60, 60, 120] : [-70, -120, 60, 60];
    if (id === 'shoulder') b[1] = -175;
    for (let v = J.min; v <= J.max; v += 5) { ang[id] = v; chain(J.limb).p.forEach(([x, y]) => { b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; }); }
    ang[id] = keep; const m = 34; return [b[0] - m, b[1] - m, b[2] - b[0] + 2 * m, b[3] - b[1] + 2 * m];
  }
  const reach = id => { const p = chain(JOINTS[id].limb).p, b = box(id); const down = p[3][1] > b[1] + b[3] * .5, y = p.map(q => q[1]); return { low: down ? -1 : 1, from: down ? Math.min(...y) : Math.max(...y) }; }; // labels go above a hanging arm, below a raised one
  return { ang, reach, paint, setHot, draw, aim, box, F, forces, sweep, loadKey, sq, pose };
})();
