import '@fontsource-variable/bricolage-grotesque/wdth.css';
import './style.css';
import { T } from './i18n.js'; import { CASES, SCAMS, TOTAL, decode } from './cases.js'; import { H } from './help.i18n.js'; import { markup, wire } from './help.js'; import { film } from './film.js';
const lang = document.documentElement.lang === 'en' ? 'en' : 'es', t = T[lang], cases = CASES[lang], $ = (s) => document.querySelector(s), qs = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, still = qs.has('still'), dare = decode(qs.get('r'));
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };

const h = H[lang], parts = markup(h, t);
$('#app').innerHTML = `${parts.top}<main>${parts.mid}</main>
<div class="story">${t.film.map((f) => `<section data-clip="${f.clip}"><div class="shot"><video muted playsinline preload="none" aria-hidden="true"></video></div><div class="say"><h2>${f.big}${f.count ? `<span class="tally">${f.count(23)}</span>` : ''}</h2><div><p>${f.p}</p><a href="${f.u}" target="_blank" rel="noopener">${f.s}</a></div></div></section>`).join('')}</div>
<section class="stage" id="practica"><div id="css"></div><canvas id="c" aria-hidden="true"></canvas><div class="side" id="side" tabindex="-1"></div><div class="screen" id="screen"></div></section>
<main>${parts.install}</main>
<footer><p>${t.by}</p><a href="https://pablo-sanchez-portafolio.vercel.app" target="_blank" rel="noopener">${t.work}</a></footer>`;

/* ---------- Simulator ---------- */
const side = $('#side'), screen = $('#screen'); let view = null, i = 0, marks = '', worst = [], run = 0;
const setSide = (cls, ...kids) => { side.className = 'side ' + cls; side.replaceChildren(...kids); side.scrollTop = 0; if (cls === 'intro' || cls === 'play') measure(); };
const measure = () => { const r = side.getBoundingClientRect(), s = $('.stage').getBoundingClientRect(); view?.top(r.bottom - s.top + 14); };
new ResizeObserver(() => { if (/intro|play/.test(side.className)) measure(); }).observe(side);
const bar = () => el('div', 'bar', '9:41', el('i'));
function intro() {
  i = 0; marks = ''; worst = []; run++;
  const kids = [el('h2', 'turn', dare ? (dare.fell ? t.dare(dare.fell, SCAMS) : t.dare0(SCAMS)) : t.simT), el('p', 'lead', t.lead)];
  if (!still) kids.push(btn('go', t.start, () => open(true)), el('p', 'note', t.time)); setSide('intro', ...kids);
  screen.className = 'screen lock'; screen.replaceChildren(bar(), el('div', 'clock', '9:41'), ...[1, 0, 4, 6].map((n) => el('div', 'notif', el('b', '', cases[n].from), el('small', '', t.now), el('p', '', cases[n].n.a.m[0]))));
  view?.set('idle');
}
function open(focus) {
  const c = cases[i], id = ++run; view?.set('risk', { risk: 0 });
  setSide('play', el('p', 'count', t.step(i + 1, TOTAL)), el('h2', 'know', c.know)); if (focus) side.focus({ preventScroll: true });
  const log = el('div', 'log'), opts = el('div', 'opts'); log.setAttribute('role', 'log'); opts.setAttribute('role', 'group'); opts.setAttribute('aria-label', t.reply);
  screen.className = 'screen chat'; screen.replaceChildren(bar(), el('div', 'who', el('span', 'ava', c.from[0]), c.from), log, opts);
  const down = () => { log.scrollTop = log.scrollHeight; };
  let depth = -1; const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
  async function node(k) {
    const n = c.n[k]; depth++; view?.set('risk', { risk: depth }); opts.replaceChildren();
    if (n.page) { const [brand, due, a, b, left] = n.page; log.append(el('div', 'page', el('b', '', brand), el('strong', '', due), el('span', 'fake', a), el('span', 'fake', b), el('em', '', left))); down(); }
    for (const m of n.m) { const dots = el('div', 'msg typing', el('i'), el('i'), el('i')); dots.setAttribute('aria-hidden', 'true'); log.append(dots); down(); await wait(Math.min(1300, 450 + m.length * 9)); if (id !== run) return; dots.replaceWith(el('div', 'msg', m)); down(); }
    await wait(250); if (id !== run) return;
    opts.replaceChildren(...n.c.map(([label, to]) => btn('', label, async () => {
      opts.replaceChildren(); log.append(el('div', 'msg me', label)); down(); await wait(500); if (id !== run) return;
      if (to[0] === '!') end(c, to.slice(1), label, depth); else node(to);
    }))); down();
  }
  node('a');
}
function end(c, how, label, depth) {
  const key = { fell: 'f', safe: 's', ok: 'k', over: 'o' }[how]; marks += key; if (how === 'fell') worst.push(c.trick);
  view?.set(how === 'fell' ? 'fell' : 'safe', { bait: c.real ? null : c.bait });
  const title = how === 'safe' && depth > 0 ? t.late : t[how], last = i === TOTAL - 1;
  const kids = [el('h2', 'verdict', title)];
  if (how === 'fell' || how === 'over') kids.push(el('p', 'moment', (how === 'fell' ? t.moment : t.momentOver) + ' ', el('q', '', label)));
  kids.push(el('p', '', c.trick ? el('strong', '', t.trick(c.trick) + ' ') : '', c.why), el('h3', '', c.real ? t.signsReal : t.signs), el('ul', '', ...c.signs.map((s) => el('li', '', s))), el('h3', '', t.tip), el('p', '', c.tip),
    btn('go', last ? t.finish : t.next, () => { i++; last ? result() : open(true); }));
  const show = () => { setSide('end ' + key, ...kids); side.focus({ preventScroll: true }); screen.className = 'screen done ' + key; screen.replaceChildren(bar(), el('strong', '', t.scr[key])); };
  const id = run; how === 'fell' && !reduced ? setTimeout(() => id === run && show(), 900) : show();
}
function result() {
  run++; const { fell, over } = decode(marks); view?.set(fell ? 'fell' : 'safe');
  const url = `${location.origin}${location.pathname}?r=${marks}`;
  const list = el('ul', 'recap', ...cases.map((c, n) => el('li', marks[n], el('span', '', c.from), el('b', '', t.tags[marks[n]])))), note = el('p', 'note'); note.setAttribute('role', 'status');
  const li = el('a', 'alt', t.li); li.href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url); li.target = '_blank'; li.rel = 'noopener';
  setSide('end result', el('h2', 'verdict', fell ? t.rn(fell, SCAMS) : t.r0), el('p', '', fell ? t.rSub(new Intl.ListFormat(lang).format(worst)) : t.rSub0, over ? ' ' + t.rOver(over) : ''), list,
    el('div', 'row', btn('go', t.dareBtn, async () => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: t.title, text: t.dareText, url }); else { await navigator.clipboard.writeText(url); note.textContent = t.copied; } } catch (e) { if (e.name !== 'AbortError') note.textContent = `${t.copyFail} ${url}`; } }), li, btn('alt', t.card, () => card(fell)), btn('alt', t.again, () => { intro(); side.focus({ preventScroll: true }); })), note);
  side.focus({ preventScroll: true }); screen.className = 'screen done ' + (fell ? 'f' : 's'); screen.replaceChildren(bar(), el('strong', '', fell ? `${fell}/${SCAMS}` : t.scr.s));
}
async function card(fell) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1080; const x = c.getContext('2d'), f = (w, s) => { x.font = `${w} ${s}px "Bricolage Grotesque Variable", sans-serif`; };
  const wrap = (s, X, y, max, lh) => { let l = ''; for (const w of s.split(' ')) { if (l && x.measureText(l + w).width > max) { x.fillText(l, X, y); y += lh; l = ''; } l += w + ' '; } x.fillText(l, X, y); return y + lh; };
  x.fillStyle = '#2140b8'; x.fillRect(0, 0, 1080, 1080); x.strokeStyle = '#dfe6ff'; x.lineWidth = 5; x.beginPath(); x.moveTo(900, 0); x.lineTo(900, 560); x.stroke(); x.strokeStyle = '#cfd6e6'; x.lineWidth = 24; x.lineCap = 'round'; x.beginPath(); x.moveTo(900, 570); x.lineTo(900, 720); x.arc(820, 720, 80, 0, Math.PI * 1.08); x.stroke();
  for (const [a, b, q] of [[Math.PI, 0, '#ff4b33'], [0, Math.PI, '#fff']]) { x.fillStyle = q; x.beginPath(); x.arc(900, 300, 62, a, b); x.fill(); }
  x.fillStyle = '#fff'; x.textBaseline = 'top'; f(600, 52); x.fillText(t.cardTop, 76, 76); f(800, 118); wrap(fell ? t.rn(fell, SCAMS) : t.r0, 72, 300, 640, 118); f(500, 42); x.fillText(t.cardBottom, 76, 930);
  const b = await new Promise((r) => c.toBlob(r)), a = el('a'); a.href = URL.createObjectURL(b); a.download = `${lang === 'es' ? 'caerias' : 'would-you-bite'}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

document.body.classList.toggle('still', still); intro();
const near = new Promise((r) => { if (still) return r(); new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); r(); } }, { rootMargin: '1200px' }).observe($('#practica')); });
const reel = still ? null : film({ t, reduced, $ });
wire({ h, t, lang, el, btn });
if (dare) { side.classList.add('dared'); $('#practica').scrollIntoView(); }
try {
  await near; const { createScene } = await import('./scene.js');
  view = await createScene($('.stage'), $('#c'), $('#css'), screen, { reduced }); await document.fonts.ready; measure(); if (side.classList.contains('intro')) view.set('idle');
  let last = performance.now(), vis = true; new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe($('.stage'));
  const loop = (n) => { const dt = Math.min(.05, (n - last) / 1000); last = n; if (vis) view.render(dt); requestAnimationFrame(loop); }; view.render(.016); requestAnimationFrame(loop); document.body.classList.add('ready');
  if (import.meta.env.DEV) window.__tick = (s) => { for (let n = 0; n < s * 30; n++) view.render(1 / 30); };
} catch (e) { console.error(e); view = null; document.body.classList.add('flat'); $('.stage').append(screen); } // no WebGL: same phone, without 3D
