/* Draws the movements in data-turns.js from sheets of ready-made poses (img/t-*.webp, described in turns.js).
   Every muscle is its own layer, so it can light up on its own. */
const Turn = (() => {
  const ang = {}, key = (j, t) => j + '-' + t;
  for (const [j, T] of Object.entries(TURNS)) for (const [t, d] of Object.entries(T)) ang[key(j, t)] = d.start;
  let hot = '', cur = '', still = 0, fineAt = '';
  const at = (S, a) => { const n = S.a.length - 1; return Math.round(Math.max(0, Math.min(n, (a - S.a[0]) / (S.a[n] - S.a[0]) * n))); }; // nearest pose
  // the pose to draw. Zoomed in and still, it rests on the nearest one that has a finer picture (every other one)
  let rest = null;
  const pose = (S, k) => { const i = at(S, ang[k]); return S.mid && i % 2 && rest && rest.k === k && rest.a === ang[k] ? i + (ang[k] < S.a[i] ? -1 : 1) : i; };
  const cell = (L, i) => `${(i % L.c) * L.b[2]} ${Math.floor(i / L.c) * L.b[3]} ${L.b[2]} ${L.b[3]}`;
  const pair = (S, n, L) => sheet(L, 0) + (S.mid ? sheet(S.mid[n], 0, ' mid') : '');
  const sheet = (L, i, c = '') => `<svg class="sheet${c}" x="${L.b[0]}" y="${L.b[1]}" width="${L.b[2]}" height="${L.b[3]}" viewBox="${cell(L, i)}" preserveAspectRatio="none"><image href="img/${L.f}" width="${L.b[2] * L.c}" height="${L.b[3] * L.r}" preserveAspectRatio="none"/></svg>`;
  const dots = p => 'M' + p.map(q => q.join()).join('L');
  function draw(svg, j, t, dir) {
    const k = key(j, t), S = SHEETS[k], D = TURNS[j][t], on = (dir > 0 ? D.pos : D.neg).on, i0 = pose(S, k), names = Object.keys(S.m);
    if (cur !== k || !svg.querySelector('.turn')) {
      cur = k; hot = '';
      svg.innerHTML = `<g class="turn"><g class="tb">${pair(S, 'base', S.base)}</g>${names.map(n => `<g class="tm" data-m="${n}">${pair(S, n, S.m[n])}</g>`).join('')}</g><g>${names.map(n => `<path class="hit" data-h="m:${n}"/>`).join('')}</g><path class="arc" d="${dots(S.g)}"/><circle class="grab ring" id="grab"/>`;
    }
    // every other pose is on a second set of sheets (S.mid)
    const odd = !!S.mid && i0 % 2 === 1, at0 = S.mid ? i0 >> 1 : i0, A = svg.querySelectorAll('.sheet:not(.mid)'), B = svg.querySelectorAll('.mid');
    [S.base, ...names.map(n => S.m[n])].forEach((L, i) => { const M = odd ? S.mid[names[i - 1] || 'base'] : L, e = odd ? B[i] : A[i]; e.setAttribute('viewBox', cell(M, at0)); A[i].style.display = odd ? 'none' : ''; if (B[i]) B[i].style.display = odd ? '' : 'none'; });
    svg.querySelectorAll('.tm').forEach(e => { e.classList.toggle('on', on.includes(e.dataset.m)); e.classList.toggle('hot', e.dataset.m === hot); });
    svg.querySelectorAll('.hit').forEach((e, i) => { const h = S.m[names[i]].h[i0]; e.setAttribute('d', h.length ? dots(h) : ''); });
    const g = S.g[i0], e = svg.querySelector('#grab'); e.setAttribute('cx', g[0]); e.setAttribute('cy', g[1]); e.setAttribute('r', 15 * svg.viewBox.baseVal.width / (svg.clientWidth || 600));
    return names.map(n => { const [x, y] = S.m[n].p[i0]; return { name: n, on: on.includes(n), x, y }; });
  }
  const points = (j, t) => Object.values(SHEETS[key(j, t)].m).map(l => l.p[pose(SHEETS[key(j, t)], key(j, t))]);
  /* Zoomed in: once the limb is still, swap in the finer picture of this pose (img/x/). */
  function fine(svg, j, t, z, settle) {
    const k = key(j, t), S = SHEETS[k], i = pose(S, k), X = S.x, id = k + '-' + (S.mid ? i >> 1 : i);
    if (z < 1.25 && rest) { rest = null; clearTimeout(still); if (S.mid) return settle(); }
    if (fineAt && (fineAt !== id || S.mid && i % 2 || z < 1.25 || !svg.querySelector('.fine'))) { svg.querySelectorAll('.fine').forEach(e => e.remove()); svg.querySelector('.turn')?.classList.remove('sharp', 'ready'); fineAt = ''; }
    clearTimeout(still); if (!X || z < 1.25) return;
    if (S.mid && i % 2) { const a = ang[k]; still = setTimeout(() => { if (cur === k && ang[k] === a) { rest = { k, a }; settle(); } }, 200); return; }
    if (fineAt === id) return;
    still = setTimeout(async () => {
      const im = new Image(); im.src = `img/x/${id}.webp?v=${X.v}`; try { await im.decode(); } catch { return; } // offline and not seen before: the ordinary picture stays
      if (cur !== k || pose(S, k) !== i || fineAt === id || !svg.querySelector('.turn') || !svg.closest('.zoomed')) return;
      for (const g of svg.querySelectorAll('.tb,.tm')) { const [x, y, w, h, X0, Y0, w1, h1] = X.l[g.dataset.m || 'base']; g.insertAdjacentHTML('beforeend', `<svg class="fine" x="${X0}" y="${Y0}" width="${w1}" height="${h1}" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="none"><image href="${im.src}" width="${X.w}" height="${X.h}"/></svg>`); }
      // the ordinary picture goes only once every layer of the finer one has loaded and been drawn, or the figure would blink out
      fineAt = id; const turn = svg.querySelector('.turn'), mine = [...svg.querySelectorAll('.fine')];
      const ok = await Promise.all(mine.map(e => new Promise(r => { const q = e.firstChild; q.onload = () => r(true); q.onerror = () => r(false); setTimeout(r, 8000, false); })));
      if (!mine.every(e => e.isConnected)) return; // moved on meanwhile
      if (!ok.every(Boolean)) { mine.forEach(e => e.remove()); fineAt = ''; return; }
      turn.classList.add('ready'); await new Promise(r => setTimeout(r, 120));
      if (mine.every(e => e.isConnected)) turn.classList.add('sharp');
    }, 140);
  }
  /* One fixed place for every label, used at every angle, so that labels never move while the limb does.
     W, H: stage in pixels. sets: groups of names shown together. size: name -> width in pixels.
     S.u marks every part of the picture that the figure touches at any angle (one number per row, one bit per column).
     The figure is drawn as large as it can be with the labels standing clear of all of that, and of the ring you drag. */
  const plans = {};
  function plan(j, t, W, H, sets, size) {
    const k = [key(j, t), W, H, sets.flat().map(n => Math.round(size[n])).join()].join('|'); if (plans[k]) return plans[k];
    const S = SHEETS[key(j, t)], [bx, by, bw, bh] = S.box, lh = 26, tall = Math.max(...sets.map(s => s.length)), edge = W < 500 ? 6 : 14, cols = 40, cw = bw / cols, rh = bh / S.u.length;
    const solid = []; S.u.forEach((r, y) => { for (let x = 0; x < cols; x++) if (r[x] === '1') solid.push([x * cw, y * rh]); });
    const both = Object.fromEntries(sets.flat().map(n => [n, S.m[n].p])), mean = (n, q) => both[n].reduce((a, p) => a + p[q], 0) / both[n].length;
    let best = null; const zm = Math.min((W - 12) / bw, (H - 12) / bh), all = sets.flat(), some = S.a.map((_, i) => i).filter(i => i % 4 === 0);
    for (const sides of W < 500 ? [[0], [1]] : [[0], [1], [0, 1]]) {
      const per = Math.ceil(tall / sides.length), split = s => { if (sides.length === 1) return [s]; const o = [...s].sort((a, b) => mean(a, 0) - mean(b, 0)); return [o.slice(0, Math.ceil(o.length / 2)), o.slice(Math.ceil(o.length / 2))]; };
      const parts = sets.map(split), wide = sides.map((_, i) => Math.max(...parts.map(p => Math.max(0, ...p[i].map(n => size[n])))));
      for (const gap of [18, 9]) for (let v = 0; v <= 10; v++) {
        const run = per * lh + (per - 1) * gap, room = H - 2 * edge - run - (W < 500 ? 0 : 30); if (room < 0) continue;
        const top = Math.max(edge + room * v / 10, W < 500 && !sides.includes(1) ? 0 : 58); // the zoom buttons are top right
         if (top + run > H - (W < 500 ? edge : 44)) continue; const rects = sides.map((d, i) => d ? [W - edge - wide[i], top, W - edge, top + run] : [edge, top, edge + wide[i], top + run]);
        const clear = (z, ox, oy) => S.g.every(([x, y]) => { const a = ox + (x - bx) * z, b = oy + (y - by) * z; return a > 18 && a < W - 18 && b > 18 && b < H - 18 && (a < W - 118 || b > 70) && rects.every(([x0, y0, x1, y1]) => a > x1 + 26 || a < x0 - 26 || b > y1 + 22 || b < y0 - 22); }) && rects.every(([x0, y0, x1, y1]) => solid.every(([x, y]) => { const a = ox + x * z, b = oy + y * z; return a > x1 + 10 || a + cw * z < x0 - 10 || b > y1 + 6 || b + rh * z < y0 - 6; }));
        for (let z = zm; z > .1; z *= .96) {
          if (best && z / zm <= best.score) break; // cannot do better than this any more
          const sx = W - bw * z, oy = (H - bh * z) / 2;
          for (const fx of [.5, .4, .6, .3, .7, .2, .8, .1, .9, 0, 1]) {
            const ox = sx * fx; if (!clear(z, ox, oy)) continue;
            let len = 0, n = 0, steep = 0; parts.forEach(p => sides.forEach((d, i) => { const o = [...p[i]].sort((a, b) => mean(a, 1) - mean(b, 1)); o.forEach((name, q) => some.forEach(f => { const [x, y] = both[name][f]; const dx = (ox + (x - bx) * z - (d ? W - edge - wide[i] : edge + wide[i])) * (d ? -1 : 1), dy = oy + (y - by) * z - (top + (run - (o.length - 1) * (lh + gap)) / 2 + q * (lh + gap)); len += Math.hypot(dx, dy); if (Math.abs(dy) > 40 && dx < .4 * Math.abs(dy)) steep++; n++; })); }));
            const score = z / zm - .75 * len / n / Math.min(W, H) - .45 * steep / n - (gap < 12 ? .02 : 0); // a large figure, and short lines that don't run in a bundle
            if (!best || score > best.score) best = { score, z, ox, oy, top, gap, sides, split, run, wide };
          }
        }
      }
    }
    const { z, ox, oy, top, gap, sides, split, run } = best, X = n => both[n].map(p => [ox + (p[0] - bx) * z, oy + (p[1] - by) * z]), P = Object.fromEntries(sets.flat().map(n => [n, X(n)])), turnOf = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    // order the names so that their lines cross as little as possible over the whole range
    const slots = sets.map(set => {
      const pos = []; const parts = split(set), names = []; sides.forEach((d, i) => { const h = parts[i].length * lh + (parts[i].length - 1) * gap, y0 = top + (run - h) / 2; [...parts[i]].sort((a, b) => mean(a, 1) - mean(b, 1)).forEach((n, q) => { names.push(n); pos.push({ left: !d, x: d ? W - edge - best.wide[i] : edge + best.wide[i], y: y0 + lh / 2 + q * (lh + gap) }); }); });
      const cost = o => { let c = 0; for (let a = 0; a < o.length; a++) { const A = P[o[a]], u = [pos[a].x, pos[a].y]; for (let f = 0; f < A.length; f += 2) { c += Math.hypot(A[f][0] - u[0], A[f][1] - u[1]) * .02; for (let b = a + 1; b < o.length; b++) { const B = P[o[b]][f], w = [pos[b].x, pos[b].y]; if (turnOf(A[f], u, B) !== turnOf(A[f], u, w) && turnOf(B, w, A[f]) !== turnOf(B, w, u)) c += 60; } } } return c; };
      let o = names, c = cost(o); for (let go = true; go;) { go = false; for (let a = 0; a < o.length; a++) for (let b = a + 1; b < o.length; b++) { if (pos[a].left !== pos[b].left && size[o[a]] !== size[o[b]] && Math.max(size[o[a]], size[o[b]]) > Math.min(...best.wide)) continue; const q = [...o]; [q[a], q[b]] = [q[b], q[a]]; const d = cost(q); if (d < c - 1e-6) { o = q; c = d; go = true; } } }
      return Object.fromEntries(o.map((n, i) => [n, { left: pos[i].left, slot: pos[i].y, x: pos[i].x }]));
    });
    return plans[k] = { vb: [bx - ox / z, by - oy / z, W / z, H / z], slots };
  }
  // the angle whose handle position is closest to the pointer
  function aim(j, t, x, y) {
    const S = SHEETS[key(j, t)], D = TURNS[j][t]; let best = 1e9, out = 0;
    for (let i = 0; i < S.g.length - 1; i++) { const [ax, ay] = S.g[i], dx = S.g[i + 1][0] - ax, dy = S.g[i + 1][1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(ax + dx * u - x, ay + dy * u - y); if (d < best) { best = d; out = S.a[i] + (S.a[i + 1] - S.a[i]) * u; } }
    return Math.round(Math.max(D.min, Math.min(D.max, out)));
  }
  return { ang, key, draw, aim, plan, points, fine, setHot(n, svg) { hot = n; svg.querySelectorAll('.tm').forEach(e => e.classList.toggle('hot', e.dataset.m === n)); } };
})();
