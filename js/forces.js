/* Static, side-view force estimate. No drawing here, so it can be tested on its own (test/forces.test.js).
   Axes: x forward, y down, metres from the hip or shoulder. Angles: 0 = pointing straight down, positive = forward.

   Body segments: Winter, Biomechanics and Motor Control of Human Movement (mass as a fraction of body mass,
   length as a fraction of height, centre of mass from the near end). Foot is measured forward from the ankle.
   Leverage (muscle moment arms, cm by joint angle) is smoothed by eye from published curves:
   hip, knee, ankle: Chen & Franklin 2025, Ann Biomed Eng. Elbow peak: Murray 2000. Shoulder: pooled means in PMC6284439.
   Wrist and the angle shape at the shoulder and elbow are approximations. */
const Forces = (() => {
  const G = 9.81, R = Math.PI / 180;
  const SEG = {
    arm: { m: [.028, .016, .006], len: [.186, .146, .108], com: [.436, .43, .506] },
    leg: { m: [.1, .0465, .0145], len: [.245, .246, .114], com: [.433, .433, .35] }
  };
  const TRUNK = { m: .678, com: .18, shoulder: .288 }; // head, arms and trunk above the hip, as fractions of height
  const ORDER = { arm: ['shoulder', 'elbow', 'wrist'], leg: ['hip', 'knee', 'ankle'] };
  const ARM = { // [angle, cm]; pos works when the joint angle increases
    shoulder: { pos: [[-60, 1.8], [0, 2.5], [60, 3.5], [120, 3.5], [180, 3]], neg: [[-60, 3], [0, 4], [60, 4.5], [120, 3.5], [180, 2.5]] },
    elbow: { pos: [[0, 2], [30, 2.8], [60, 3.6], [90, 4.2], [120, 3.9], [150, 3]], neg: [[0, 2.4], [60, 2.3], [120, 2], [150, 1.8]] },
    wrist: { pos: [[-70, 1.5], [80, 1.5]], neg: [[-70, 1.5], [80, 1.5]] },
    hip: { pos: [[-30, 4], [0, 4], [60, 4.3], [120, 4]], neg: [[-30, 4.5], [0, 5], [45, 6.2], [90, 5], [120, 4]] },
    knee: { pos: [[0, 2.8], [60, 3.8], [90, 3.5], [135, 1.9]], neg: [[0, 4.5], [30, 4.7], [60, 4.2], [90, 3.6], [135, 2.8]] },
    ankle: { pos: [[-50, 3], [0, 4], [20, 4.4]], neg: [[-50, 5.6], [0, 4.8], [20, 4.2], [35, 3.9]] }
  };
  const lever = (joint, dir, a) => {
    const t = ARM[joint][dir > 0 ? 'pos' : 'neg']; if (a <= t[0][0]) return t[0][1] / 100;
    for (let i = 1; i < t.length; i++) if (a <= t[i][0]) { const k = (a - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return (t[i - 1][1] + k * (t[i][1] - t[i - 1][1])) / 100; }
    return t.at(-1)[1] / 100;
  };
  const unit = a => [Math.sin(a * R), Math.cos(a * R)];

  // two-legged squat: shin leans, foot stays flat, trunk leans just enough to keep the weight over the midfoot
  function squat(knee, mass, height, load) {
    const df = Math.min(35, 5 + .35 * knee), a = [knee - df, -df, 90], S = SEG.leg, cop = .04 + .01 * Math.min(1, knee / 60);
    const x1 = S.len[0] * unit(a[0])[0], x2 = x1 + S.len[1] * unit(a[1])[0], foot = x2 + cop;
    const legs = 2 * mass * (S.m[0] * S.com[0] * x1 + S.m[1] * (x1 + S.com[1] * (x2 - x1)) + S.m[2] * (x2 + S.com[2] * S.len[2]));
    const s = ((mass + load) * foot - legs) / (TRUNK.m * mass * TRUNK.com + load * TRUNK.shoulder);
    const lean = Math.asin(Math.max(-1, Math.min(1, s))) / R;
    return { a, lean, cop: cop * height, joints: { hip: a[0] + lean, knee, ankle: df } };
  }

  /* o: { joint, a: [segment directions], angle: joint angle, mass, height, load, squat: pose or null, pull(dir): unit vector of the muscle on the far bone } */
  function solve(o) {
    const limb = ORDER.arm.includes(o.joint) ? 'arm' : 'leg', S = SEG[limb], j = ORDER[limb].indexOf(o.joint), p = [[0, 0]];
    S.len.forEach((l, i) => { const u = unit(o.a[i]); p.push([p[i][0] + u[0] * l * o.height, p[i][1] + u[1] * l * o.height]); });
    const on = (i, t) => [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t];
    const F = []; // [force x, force y, point]
    for (let i = j; i < 3; i++) F.push([0, S.m[i] * o.mass * G, on(i, S.com[i]), 'limb']);
    const spot = limb === 'arm' ? [2, .5] : o.joint === 'ankle' ? [2, .6] : [1, .95];
    if (o.squat) F.push([0, -(o.mass + o.load) * G / 2, [p[2][0] + o.squat.cop, p[2][1]], 'floor']);
    else if (o.load) F.push([0, o.load * G, on(...spot), 'load']);
    // moment the outside forces make about the joint, in the direction that increases the segment angle
    const c = p[j], turn = F.reduce((s, [fx, fy, q]) => s + fx * (q[1] - c[1]) - fy * (q[0] - c[0]), 0);
    const need = -turn * (o.joint === 'knee' ? -1 : 1), dir = need >= 0 ? 1 : -1;
    const r = lever(o.joint, dir, o.angle), pull = Math.abs(need) / r, u = o.pull ? o.pull(dir) : [0, -1];
    const jr = [-(F.reduce((s, f) => s + f[0], 0) + u[0] * pull), -(F.reduce((s, f) => s + f[1], 0) + u[1] * pull)];
    const out = F.find(f => f[3] !== 'limb'), lw = F.filter(f => f[3] === 'limb'), W = lw.reduce((s, f) => s + f[1], 0);
    const lc = lw.reduce((s, f) => s + f[1] * f[2][0], 0) / W;
    return { dir, moment: need, lever: r, pull, joint: Math.hypot(...jr), jointVec: jr, spot, cap: o.joint === 'knee' && dir < 0 ? 2 * pull * Math.sin(Math.min(o.angle, 120) / 2 * R) : 0,
      out: out ? { force: Math.abs(out[1]), arm: Math.abs(out[2][0] - c[0]), x: out[2][0] - c[0] } : null, limb: { force: W, arm: Math.abs(lc - c[0]), x: lc - c[0] } };
  }
  return { solve, squat, lever, SEG, G };
})();
if (typeof module !== 'undefined') module.exports = Forces;
