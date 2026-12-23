/* Shared drawing helpers. The anatomy itself is in js/plates.js and img/. */
const spline = (p, close) => {
  const n = p.length, at = i => close ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  let d = `M${p[0]}`;
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = 6;
    d += `C${(b[0] + (c[0] - a[0]) / k).toFixed(1)},${(b[1] + (c[1] - a[1]) / k).toFixed(1)} ${(c[0] - (e[0] - b[0]) / k).toFixed(1)},${(c[1] - (e[1] - b[1]) / k).toFixed(1)} ${c}`;
  }
  return d + (close ? 'Z' : '');
};
const plate = (name, cls = '', extra = '') => { const [x, y, w, h] = PLATES[name]; return `<image href="img/${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}" ${extra}/>`; };

/* Label anchors: [part of a branch name, how far along it] or [x, y]. SIDE is the side view of the head. */
const SPOTS = {
  brain: [24, 42], cord: [0, 245], central: [0, 200], peripheral: ['Sciatic nerve', .5], cranial: ['Facial', .5], cervical: [24, 98], brachial: ['Inferior trunk', .5], thoracic: [66, 236], lumbar: ['Iliohypogastric', .6], sacral: ['Posterior femoral cutaneous', .1], autonomic: [10, 330],
  sympathetic: [12, 290], parasympathetic: ['Vagus nerve (X)', .4], enteric: [36, 354], phrenic: [16, 200], axillary: ['Axillary nerve', .8], musculo: ['Musculocutaneous nerve', .5], radial: ['Radial nerve', .75], median: ['Median nerve', .8], ulnar: ['Ulnar nerve', .62],
  femoral: ['Femoral nerve', .6], obturator: ['Anterior branch of obturator', .35], lfcn: ['Lateral femoral', .6], gluteal: ['Superior gluteal', .9], pudendal: ['Pudendal', .7], sciatic: ['Sciatic nerve', .6], tibial: ['Tibial nerve', .5], fibular: ['Common fibular', .9], sural: ['Sural nerve', .6]
};
const SIDE = { cerebrum: [8, 34], cerebellum: [-26, 78], brainstem: [-6, 86] };
function spot(id) {
  const s = SPOTS[id]; if (!s || typeof s[0] === 'number') return s;
  const p = NPATHS[id === 'peripheral' ? 'sciatic' : id].filter(b => b[0].includes(s[0])).map(b => b[2]).sort((a, b) => len(b) - len(a))[0]; let t = len(p) * s[1];
  for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (t <= d) return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t / d, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t / d]; t -= d; }
  return p.at(-1);
}
const len = p => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
