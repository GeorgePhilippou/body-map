/* Draws the movements in data-turns.js from sheets of ready-made poses (img/t-*.webp, described in turns.js).
   Every muscle is its own layer, so it can light up on its own. */
const Turn = (() => {
  const ang = {}, key = (j, t) => j + '-' + t;
  for (const [j, T] of Object.entries(TURNS)) for (const [t, d] of Object.entries(T)) ang[key(j, t)] = d.start;
  let hot = '', cur = '';
  const at = (S, a) => { // nearest pose, and the exact place between two poses for labels and the handle
    const n = S.a.length - 1, f = Math.max(0, Math.min(n, (a - S.a[0]) / (S.a[n] - S.a[0]) * n)), i = Math.min(n - 1, Math.floor(f)); return { i: Math.round(f), mix: q => q[i].map((v, k) => v + (q[i + 1][k] - v) * (f - i)) };
  };
  const cell = (L, i) => `${(i % L.c) * L.b[2]} ${Math.floor(i / L.c) * L.b[3]} ${L.b[2]} ${L.b[3]}`;
  const sheet = (L, i) => `<svg class="sheet" x="${L.b[0]}" y="${L.b[1]}" width="${L.b[2]}" height="${L.b[3]}" viewBox="${cell(L, i)}" preserveAspectRatio="none"><image href="img/${L.f}" width="${L.b[2] * L.c}" height="${L.b[3] * L.r}" preserveAspectRatio="none"/></svg>`;
  const dots = p => 'M' + p.map(q => q.join()).join('L');
  function draw(svg, j, t, dir) {
    const k = key(j, t), S = SHEETS[k], D = TURNS[j][t], on = (dir > 0 ? D.pos : D.neg).on, p = at(S, ang[k]), names = Object.keys(S.m);
    if (cur !== k || !svg.querySelector('.turn')) {
      cur = k; hot = '';
      svg.innerHTML = `<g class="turn"><g class="tb">${sheet(S.base, p.i)}</g>${names.map(n => `<g class="tm" data-m="${n}">${sheet(S.m[n], p.i)}</g>`).join('')}</g><g>${names.map(n => `<path class="hit" data-h="m:${n}"/>`).join('')}</g><path class="arc" d="${dots(S.g)}"/><circle class="grab ring" id="grab"/>`;
    }
    [S.base, ...names.map(n => S.m[n])].forEach((L, i) => svg.querySelectorAll('.sheet')[i].setAttribute('viewBox', cell(L, p.i)));
    svg.querySelectorAll('.tm').forEach(e => { e.classList.toggle('on', on.includes(e.dataset.m)); e.classList.toggle('hot', e.dataset.m === hot); });
    svg.querySelectorAll('.hit').forEach((e, i) => { const h = S.m[names[i]].h[p.i]; e.setAttribute('d', h.length ? dots(h) : ''); });
    const g = p.mix(S.g), e = svg.querySelector('#grab'); e.setAttribute('cx', g[0]); e.setAttribute('cy', g[1]); e.setAttribute('r', 15 * svg.viewBox.baseVal.width / (svg.clientWidth || 600));
    return names.map(n => { const [x, y] = p.mix(S.m[n].p); return { name: n, on: on.includes(n), x, y }; });
  }
  // the angle whose handle position is closest to the pointer
  function aim(j, t, x, y) {
    const S = SHEETS[key(j, t)], D = TURNS[j][t]; let best = 1e9, out = 0;
    for (let i = 0; i < S.g.length - 1; i++) { const [ax, ay] = S.g[i], dx = S.g[i + 1][0] - ax, dy = S.g[i + 1][1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + dx * u - x, ay + dy * u - y); if (d < best) { best = d; out = S.a[i] + (S.a[i + 1] - S.a[i]) * u; } }
    return Math.round(Math.max(D.min, Math.min(D.max, out)));
  }
  return { ang, key, draw, aim, box: (j, t) => SHEETS[key(j, t)].box, setHot(n, svg) { hot = n; svg.querySelectorAll('.tm').forEach(e => e.classList.toggle('hot', e.dataset.m === n)); } };
})();
