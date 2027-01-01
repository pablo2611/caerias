// Silent clips: loaded only when they come near, played only while visible
export function film({ t, reduced, $ }) {
  const tall = innerWidth / innerHeight < .8, base = new URL(document.documentElement.lang === 'en' ? '../video/' : './video/', document.baseURI).href;
  let off = reduced; const vids = [...document.querySelectorAll('[data-clip]')].map((s) => ({ s, v: s.querySelector('video'), seen: false })), btn = $('#pause'), tally = $('.tally');
  for (const x of vids) x.v.poster = base + x.s.dataset.clip + (tall ? '-tall' : '') + '.jpg';
  const load = (x) => { if (!x.v.src) { x.v.preload = 'auto'; x.v.src = base + x.s.dataset.clip + (tall ? '-tall' : '') + '.mp4'; } };
  const sync = () => { btn.textContent = off ? t.play : t.pause; for (const x of vids) { if (x.seen && !off) { load(x); x.v.play().catch(() => {}); } else x.v.pause(); } };
  btn.onclick = () => { off = !off; sync(); };
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !off) load(vids.find((x) => x.v === e.target)); }), { rootMargin: '900px' });
  const see = new IntersectionObserver((es) => { es.forEach((e) => { const x = vids.find((y) => y.v === e.target), was = x.seen; x.seen = e.intersectionRatio > .35; if (x.seen && !was && x.v.ended) x.v.currentTime = 0; }); sync(); }, { threshold: [0, .36, .7] });
  vids.forEach((x) => { near.observe(x.v); see.observe(x.v); });
  // The tally follows the film: phone number g leaves at frame 34 + 4.6 g
  const d = vids.find((x) => x.s.dataset.clip === 'd').v;
  const count = () => { const n = Math.max(0, Math.min(23, Math.floor((d.currentTime * 24 - 34) / 4.6) + 1)); tally.textContent = t.film[0].count(n); if (!d.paused) requestAnimationFrame(count); };
  d.addEventListener('play', count); d.addEventListener('ended', () => { tally.textContent = t.film[0].count(23); });
}
