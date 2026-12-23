/* Saves the drawings for offline use, a few at a time, once the app itself is up and running.
   If the app is closed part-way, the next visit carries on from where it stopped. Needs sw.js, which does the storing. */
if ('serviceWorker' in navigator && 'caches' in window && isSecureContext) addEventListener('load', async () => {
  if (navigator.connection?.saveData) return;
  if (!navigator.serviceWorker.controller) await new Promise(go => navigator.serviceWorker.addEventListener('controllerchange', go, { once: true }));
  await new Promise(go => setTimeout(go, 3000));
  const sheets = Object.values(SHEETS).flatMap(s => [s.base, ...Object.values(s.m), ...Object.values(s.mid || {})].map(l => `img/${l.f}`)), files = [...Object.keys(PLATES).map(n => `img/${n}.webp`), ...sheets];
  // sheets carry a version (?v=) so that an old saved picture is never paired with a new layout; drop the ones no longer used
  const full = f => new URL(f, document.baseURI).href, keep = new Set(sheets.map(full));
  for (const n of await caches.keys()) if (n.startsWith(`app:${new URL('.', document.baseURI).pathname}:`)) { const c = await caches.open(n); for (const r of await c.keys()) { const x = r.url.match(/\/img\/x\/(.+)-\d+\.webp\?v=(\w+)/); if (r.url.includes('/img/t-') && !keep.has(r.url) || x && SHEETS[x[1]]?.x?.v !== x[2]) await c.delete(r); } } // img/x holds the finer pictures for zooming; they are kept as they are looked at
  const next = async () => { for (let f; f = files.shift();) try { if (!await caches.match(full(f))) await (await fetch(f)).blob(); } catch { return; } };
  await Promise.all([next(), next(), next()]);
});
