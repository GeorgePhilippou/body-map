/* Looking closer. cam.z = how many times larger than the whole picture; x, y = the point of the drawing in the middle of the stage.
   Pinch, trackpad pinch or ctrl + wheel, double tap, and the buttons. Once zoomed in, drag to move about.
   host: { fig, stage, home() the whole picture's box, redraw(), focus() where the + button aims first, free(target) nothing there to press, busy() a limb is being dragged } */
function makeZoom(host) {
  const { fig, stage } = host, MAX = 5, cam = { z: 1, x: 0, y: 0 }, calm = matchMedia('(prefers-reduced-motion:reduce)');
  const bar = document.createElement('div'); bar.id = 'zoom'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Zoom');
  bar.innerHTML = '<button type="button" data-z="labels" aria-pressed="true" hidden>Labels</button><button type="button" data-z="fit" aria-label="Show the whole picture" hidden>Fit</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="in" aria-label="Zoom in">+</button>'; stage.append(bar);
  const B = Object.fromEntries([...bar.children].map(b => [b.dataset.z, b]));
  let frame = 0, glide = 0;
  const box = b => { // the part of the whole picture b that shows
    if (cam.z <= 1.001) return b; const w = b[2] / cam.z, h = b[3] / cam.z, hold = (v, a, len, part) => Math.max(a + part / 2, Math.min(a + len - part / 2, v));
    cam.x = hold(cam.x, b[0], b[2], w); cam.y = hold(cam.y, b[1], b[3], h); return [cam.x - w / 2, cam.y - h / 2, w, h];
  };
  function sync() { const on = cam.z > 1.001; stage.classList.toggle('zoomed', on); B.fit.hidden = !on; B.labels.hidden = !on || !fig.querySelector('.lab'); B.out.disabled = !on; B.in.disabled = cam.z > MAX - .01; if (!on) names(true); }
  const names = on => { stage.classList.toggle('nolabs', !on); B.labels.setAttribute('aria-pressed', on); };
  function set(z, x, y) { const h = host.home(); if (!h) return; cam.z = Math.max(1, Math.min(MAX, z)); if (cam.z < 1.02) cam.z = 1; cam.x = x; cam.y = y; box(h); sync(); if (!frame) frame = requestAnimationFrame(() => { frame = 0; host.redraw(); }); }
  const reset = () => { cancelAnimationFrame(glide); cam.z = 1; sync(); };
  const mid = () => { const h = host.home(); return cam.z > 1.001 ? [cam.x, cam.y] : [h[0] + h[2] / 2, h[1] + h[3] / 2]; };
  function to(z, x, y) { // glide there
    cancelAnimationFrame(glide); z = Math.max(1, Math.min(MAX, z)); if (calm.matches) return set(z, x, y);
    const z0 = cam.z, [x0, y0] = mid(), t0 = performance.now(), step = t => { const k = Math.min(1, Math.max(0, (t - t0) / 260)), e = 1 - (1 - k) ** 3; set(z0 * (z / z0) ** e, x0 + (x - x0) * e, y0 + (y - y0) * e); if (k < 1) glide = requestAnimationFrame(step); };
    glide = requestAnimationFrame(step);
  }
  const spot = (cx, cy) => { const r = fig.getBoundingClientRect(); return [(cx - r.left) / r.width - .5, (cy - r.top) / r.height - .5]; };
  const under = (cx, cy) => { const [u, v] = spot(cx, cy), [x, y] = mid(), h = host.home(); return [x + u * h[2] / cam.z, y + v * h[3] / cam.z]; };
  const hold = (z, p, cx, cy, go = set) => { z = Math.max(1, Math.min(MAX, z)); const [u, v] = spot(cx, cy), h = host.home(); go(z, p[0] - u * h[2] / z, p[1] - v * h[3] / z); }; // keep point p of the drawing under the finger
  bar.addEventListener('click', e => { const k = e.target.closest('button')?.dataset.z; if (!k) return;
    if (k === 'labels') names(stage.classList.contains('nolabs')); else if (k === 'fit') to(1, ...mid()); else if (k === 'out') to(cam.z / 1.6, ...mid()); else to(cam.z * 1.6, ...(cam.z > 1.001 ? mid() : host.focus() || mid())); });

  const P = new Map(); let grip = null, moved = false, tap = null;
  const start = () => { const q = [...P.values()]; if (q.length === 1) grip = { n: 1, at: q[0], p: under(...q[0]) }; else if (q.length === 2) { const c = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2]; grip = { n: 2, d: Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) || 1, z: cam.z, p: under(...c) }; moved = true; } else grip = null; };
  fig.addEventListener('pointerdown', e => { if (host.busy() || e.target.id === 'grab' || e.button) return; cancelAnimationFrame(glide); if (!P.size) moved = false; P.set(e.pointerId, [e.clientX, e.clientY]); start(); });
  addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (!grip) return; const q = [...P.values()];
    if (grip.n === 2 && q.length === 2) hold(grip.z * Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) / grip.d, grip.p, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2);
    else if (grip.n === 1) { if (Math.hypot(e.clientX - grip.at[0], e.clientY - grip.at[1]) > 6) moved = true; if (moved && cam.z > 1.001) { stage.classList.add('moving'); hold(cam.z, grip.p, e.clientX, e.clientY); } } });
  const end = e => { if (!P.delete(e.pointerId)) return; stage.classList.remove('moving');
    if (!P.size && e.type === 'pointerup' && !moved) { const now = performance.now();
      if (tap && now - tap.t < 320 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 26 && host.free(e.target)) { tap = null; cam.z > 1.001 ? to(1, ...mid()) : hold(2.4, under(e.clientX, e.clientY), e.clientX, e.clientY, to); } else tap = { t: now, x: e.clientX, y: e.clientY }; }
    start(); };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  fig.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true); // a drag is not a press
  fig.addEventListener('touchmove', e => { if (e.touches.length > 1 || cam.z > 1.001) e.preventDefault(); }, { passive: false });
  fig.addEventListener('wheel', e => { const k = e.deltaMode ? 16 : 1; if (e.ctrlKey || e.metaKey) { e.preventDefault(); cancelAnimationFrame(glide); hold(cam.z * Math.exp(-Math.max(-40, Math.min(40, e.deltaY * k)) * .01), under(e.clientX, e.clientY), e.clientX, e.clientY); } else if (cam.z > 1.001) { e.preventDefault(); const h = host.home(), r = fig.getBoundingClientRect(); set(cam.z, cam.x + e.deltaX * k * h[2] / cam.z / r.width, cam.y + e.deltaY * k * h[3] / cam.z / r.height); } }, { passive: false });
  let g0 = null; // Safari on a Mac reports a trackpad pinch in its own way
  fig.addEventListener('gesturestart', e => { e.preventDefault(); g0 = P.size ? null : { z: cam.z, p: under(e.clientX, e.clientY) }; });
  fig.addEventListener('gesturechange', e => { e.preventDefault(); if (g0) hold(g0.z * e.scale, g0.p, e.clientX, e.clientY); });
  sync(); return { cam, box, reset };
}
