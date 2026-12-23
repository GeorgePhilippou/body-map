// node --test test/*.test.js
const test = require('node:test'), assert = require('node:assert'), F = require('../js/forces.js');
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const base = { mass: 70, height: 1.75 };
test('elbow at 90 degrees holding 10 kg matches hand calculation', () => {
  const r = F.solve({ ...base, joint: 'elbow', a: [0, 90, 90], angle: 90, load: 10 });
  // forearm .2555 m, hand .189 m: load 98.1 N at .350 m, forearm 10.99 N at .1099 m, hand 4.12 N at .3511 m
  near(r.moment, 98.1 * .35 + 10.99 * .10987 + 4.12 * .3511, .1); near(r.pull, r.moment / .042, .1); assert.equal(r.dir, 1);
  near(r.joint, r.pull - 98.1 - 10.99 - 4.12, .5); // muscle pulls straight up, the joint pushes down
});
test('hanging limb needs no muscle', () => { for (const [joint, a] of [['elbow', [0, 0, 0]], ['shoulder', [0, 0, 0]], ['knee', [0, 0, 0]]]) near(F.solve({ ...base, joint, a, angle: 0, load: 10 }).pull, 0, 1e-6); });
test('knee straightening in the air uses the quadriceps; heel to bottom while standing uses the hamstrings', () => {
  assert.equal(F.solve({ ...base, joint: 'knee', a: [90, 90, 180], angle: 0, load: 5 }).dir, -1);
  assert.equal(F.solve({ ...base, joint: 'knee', a: [0, -90, 0], angle: 90, load: 5 }).dir, 1);
});
test('foot held up in the air uses the shin muscles', () => assert.equal(F.solve({ ...base, joint: 'ankle', a: [0, 0, 90], angle: 0, load: 0 }).dir, 1));
test('squat balances over the foot and uses quadriceps, hip extensors and calf', () => {
  for (const load of [0, 60]) for (const k of [30, 60, 90, 100]) {
    const s = F.squat(k, 70, 1.75, load); assert.ok(s.lean > 0 && s.lean < 65, 'lean ' + s.lean); assert.ok(s.joints.hip <= 125, 'hip ' + s.joints.hip);
    for (const joint of ['hip', 'knee', 'ankle']) assert.equal(F.solve({ ...base, joint, a: s.a, angle: s.joints[joint], load, squat: s }).dir, -1, `${joint} at ${k}`);
    // the whole-body check: hip moment worked out from the trunk side must equal the one from the floor side
    const top = Math.sin(s.lean * Math.PI / 180) * 1.75 * 9.81 * (.678 * 70 * .18 + load * .288) / 2;
    near(-F.solve({ ...base, joint: 'hip', a: s.a, angle: 60, load, squat: s }).moment, top, .5);
  }
});
test('deeper squat loads the knee more', () => { const f = k => { const s = F.squat(k, 70, 1.75, 0); return F.solve({ ...base, joint: 'knee', a: s.a, angle: k, load: 0, squat: s }); }; assert.ok(f(90).pull > f(60).pull && f(60).pull > f(30).pull); console.log('squat 90: pull', f(90).pull | 0, 'N, joint', (f(90).joint / 686.7).toFixed(2), 'BW, kneecap', (f(90).cap / 686.7).toFixed(2), 'BW'); });
