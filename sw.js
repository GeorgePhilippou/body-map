/* sw.js — offline support that never goes stale.
 * Part of George's app-update kit (~/Developer/app-update-kit). Do not remove.
 *
 * Same-origin files are fetched network-first (revalidating past the browser's
 * HTTP cache), so a fresh launch always gets the newest deploy. The last good
 * copy of everything visited is kept so the app still opens offline; on a slow
 * connection the saved copy is used after a few seconds and refreshed behind
 * the scenes. Other sites (maps, fonts, APIs) are left to the browser.
 *
 * No version number to bump for content changes. Only bump LOGIC if the logic
 * in this file changes. Caches are named by this app's path, so apps sharing
 * the github.io domain never delete each other's offline copies.
 */
const LOGIC = 1;
// Per app (optional): files to save on install so the app works offline after
// its first launch, and the names of caches this app used before the kit.
const PRECACHE = ['style.css', 'manifest.webmanifest', 'js/app.js', 'js/data-levels.js', 'js/data-moves.js', 'js/data-nerves.js', 'js/data-tests.js', 'js/data-turns.js', 'js/forces.js', 'js/geometry.js', 'js/movement.js', 'js/paint.js', 'js/plates.js', 'js/turning.js', 'js/turns.js', 'img/b-brainstem.webp', 'img/b-cerebellum.webp', 'img/b-cerebrum.webp', 'img/bone-b.webp', 'img/bone-f.webp', 'img/f-brainstem.webp', 'img/f-cerebellum.webp', 'img/f-cerebrum.webp', 'img/m-anterior-deltoid.webp', 'img/m-biceps.webp', 'img/m-brachialis.webp', 'img/m-calf.webp', 'img/m-femur.webp', 'img/m-foot.webp', 'img/m-forearm.webp', 'img/m-gluteus-maximus.webp', 'img/m-hamstrings.webp', 'img/m-hand.webp', 'img/m-humerus.webp', 'img/m-iliopsoas.webp', 'img/m-latissimus-dorsi.webp', 'img/m-middle-deltoid.webp', 'img/m-patella.webp', 'img/m-posterior-deltoid.webp', 'img/m-quadriceps.webp', 'img/m-shin.webp', 'img/m-skin-arm.webp', 'img/m-skin-leg.webp', 'img/m-skin-trunk.webp', 'img/m-tibialis-anterior.webp', 'img/m-triceps.webp', 'img/m-trunk.webp', 'img/m-wrist-extensors.webp', 'img/m-wrist-flexors.webp', 'img/s-brainstem.webp', 'img/s-cerebellum.webp', 'img/s-cerebrum.webp', 'img/shade-b.webp', 'img/shade-f.webp', 'img/skin-b.webp', 'img/skin-f.webp', 'img/t-ankle-inversion-base.webp', 'img/t-ankle-inversion-fibularis-brevis.webp', 'img/t-ankle-inversion-fibularis-longus.webp', 'img/t-ankle-inversion-tibialis-anterior.webp', 'img/t-ankle-inversion-tibialis-posterior.webp', 'img/t-back-flexion-base.webp', 'img/t-back-flexion-erector-spinae.webp', 'img/t-back-flexion-external-oblique.webp', 'img/t-back-flexion-multifidus.webp', 'img/t-back-flexion-rectus-abdominis.webp', 'img/t-back-rotation-base.webp', 'img/t-back-rotation-left-external-oblique.webp', 'img/t-back-rotation-left-internal-oblique.webp', 'img/t-back-rotation-right-external-oblique.webp', 'img/t-back-rotation-right-internal-oblique.webp', 'img/t-back-side-base.webp', 'img/t-back-side-left-erector-spinae.webp', 'img/t-back-side-left-external-oblique.webp', 'img/t-back-side-left-quadratus-lumborum.webp', 'img/t-back-side-right-erector-spinae.webp', 'img/t-back-side-right-external-oblique.webp', 'img/t-back-side-right-quadratus-lumborum.webp', 'img/t-elbow-rotation-base.webp', 'img/t-elbow-rotation-biceps.webp', 'img/t-elbow-rotation-pronator-quadratus.webp', 'img/t-elbow-rotation-pronator-teres.webp', 'img/t-elbow-rotation-supinator.webp', 'img/t-hip-abduction-adductor-longus.webp', 'img/t-hip-abduction-adductor-magnus.webp', 'img/t-hip-abduction-base.webp', 'img/t-hip-abduction-gluteus-medius.webp', 'img/t-hip-abduction-gluteus-minimus.webp', 'img/t-hip-abduction-gracilis.webp', 'img/t-hip-abduction-tensor-fasciae-latae.webp', 'img/t-hip-rotation-base.webp', 'img/t-hip-rotation-gluteus-medius.webp', 'img/t-hip-rotation-gluteus-minimus.webp', 'img/t-hip-rotation-obturator-internus.webp', 'img/t-hip-rotation-piriformis.webp', 'img/t-hip-rotation-quadratus-femoris.webp', 'img/t-hip-rotation-tensor-fasciae-latae.webp', 'img/t-knee-rotation-base.webp', 'img/t-knee-rotation-biceps-femoris.webp', 'img/t-knee-rotation-gracilis.webp', 'img/t-knee-rotation-popliteus.webp', 'img/t-knee-rotation-sartorius.webp', 'img/t-knee-rotation-semimembranosus.webp', 'img/t-knee-rotation-semitendinosus.webp', 'img/t-neck-flexion-base.webp', 'img/t-neck-flexion-longissimus-capitis.webp', 'img/t-neck-flexion-longus-colli.webp', 'img/t-neck-flexion-scalenes.webp', 'img/t-neck-flexion-splenius.webp', 'img/t-neck-flexion-sternocleidomastoid.webp', 'img/t-neck-flexion-upper-trapezius.webp', 'img/t-neck-rotation-base.webp', 'img/t-neck-rotation-left-splenius.webp', 'img/t-neck-rotation-left-sternocleidomastoid.webp', 'img/t-neck-rotation-right-splenius.webp', 'img/t-neck-rotation-right-sternocleidomastoid.webp', 'img/t-neck-side-base.webp', 'img/t-neck-side-left-levator-scapulae.webp', 'img/t-neck-side-left-scalenes.webp', 'img/t-neck-side-left-sternocleidomastoid.webp', 'img/t-neck-side-right-levator-scapulae.webp', 'img/t-neck-side-right-scalenes.webp', 'img/t-neck-side-right-sternocleidomastoid.webp', 'img/t-shoulder-abduction-base.webp', 'img/t-shoulder-abduction-latissimus-dorsi.webp', 'img/t-shoulder-abduction-middle-deltoid.webp', 'img/t-shoulder-abduction-pectoralis-major.webp', 'img/t-shoulder-abduction-serratus-anterior.webp', 'img/t-shoulder-abduction-supraspinatus.webp', 'img/t-shoulder-abduction-teres-major.webp', 'img/t-shoulder-rotation-base.webp', 'img/t-shoulder-rotation-infraspinatus.webp', 'img/t-shoulder-rotation-pectoralis-major.webp', 'img/t-shoulder-rotation-posterior-deltoid.webp', 'img/t-shoulder-rotation-subscapularis.webp', 'img/t-shoulder-rotation-teres-major.webp', 'img/t-shoulder-rotation-teres-minor.webp', 'img/t-wrist-deviation-base.webp', 'img/t-wrist-deviation-extensor-carpi-radialis.webp', 'img/t-wrist-deviation-extensor-carpi-ulnaris.webp', 'img/t-wrist-deviation-flexor-carpi-radialis.webp', 'img/t-wrist-deviation-flexor-carpi-ulnaris.webp', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const LEGACY = [];
const SCOPE = new URL(self.registration.scope).pathname;
const PREFIX = `app:${SCOPE}:`;
const CACHE = `${PREFIX}${LOGIC}`;
const SLOW_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all([SCOPE, ...PRECACHE].map((path) =>
        cache.add(new Request(new URL(path, self.registration.scope).href, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => (k.startsWith(PREFIX) && k !== CACHE) || LEGACY.some((old) => k === old || k.startsWith(old)))
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  if (req.headers.has('range')) return; // media seeking: let the browser handle it
  event.respondWith(networkFirst(event, req));
});

async function networkFirst(event, req) {
  const cache = await caches.open(CACHE);
  // A navigation Request can't be re-issued with options, so fetch its URL instead.
  const nav = req.mode === 'navigate';
  const network = (nav ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req, { cache: 'no-cache' }))
    .then(async (res) => {
      // Safari rejects redirected responses for navigations; hand back a clean copy.
      if (nav && res.redirected) res = new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
      if (res && res.ok && (res.type === 'basic' || res.type === 'default')) {
        const copy = res.clone();
        event.waitUntil(cache.put(req, copy).catch(() => {}));
      }
      return res;
    });
  // The saved copy of this exact page or file (e.g. app.js?v=12 offline, saved as app.js).
  const saved = cache.match(req)
    .then((hit) => hit || cache.match(req, { ignoreSearch: true }));
  // Prefer the network; fall back to the saved copy if offline or very slow.
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW_MS, 'slow'));
  try {
    const first = await Promise.race([network, slow]);
    if (first !== 'slow') return first;
    // Slow, not offline: use a saved copy of this same page only. Never swap in the
    // app's start page here, or a multi-page site shows the wrong page while it waits.
    const hit = await saved;
    if (hit) { event.waitUntil(network.catch(() => {})); return hit; }
    return await network;
  } catch (err) {
    // Offline: this page's saved copy, else (for a page visit) the app's start page,
    // so a single-page app still opens on any route.
    const hit = (await saved) || (nav ? await cache.match(SCOPE) : undefined);
    if (hit) return hit;
    throw err;
  }
}
