/* Saves the drawings for offline use, a few at a time, once the app itself is up and running.
   If the app is closed part-way, the next visit carries on from where it stopped. Needs sw.js, which does the storing. */
if ('serviceWorker' in navigator && 'caches' in window && isSecureContext) addEventListener('load', async () => {
  if (navigator.connection?.saveData) return;
  if (!navigator.serviceWorker.controller) await new Promise(go => navigator.serviceWorker.addEventListener('controllerchange', go, { once: true }));
  await new Promise(go => setTimeout(go, 3000));
  const files = [...Object.keys(PLATES), ...Object.values(SHEETS).flatMap(s => [s.base, ...Object.values(s.m)].map(l => l.f.replace('.webp', '')))].map(n => `img/${n}.webp`);
  const next = async () => { for (let f; f = files.shift();) try { if (!await caches.match(new URL(f, document.baseURI).href)) await (await fetch(f)).blob(); } catch { return; } };
  await Promise.all([next(), next(), next()]);
});
