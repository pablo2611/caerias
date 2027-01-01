import { check } from './check.js';
const ORDER = ['code', 'remote', 'gift', 'number', 'pay', 'oddlink', 'threat', 'data', 'secret', 'prize', 'easy', 'link', 'rush'];
export const nextSteps = (ids, h) => ORDER.filter((i) => ids.includes(i)).slice(0, 3).map((i) => h.act[i]);

export const markup = (h, t) => ({
  top: `<section class="hero" data-clip="abc" id="revisar"><video muted playsinline loop aria-hidden="true"></video>
<header><b>${h.brand}</b><nav>${h.nav.map(([a, b]) => `<a href="${a}">${b}</a>`).join('')}</nav><a class="lang" hreflang="${t.other === 'English' ? 'en' : 'es'}" href="${t.other === 'English' ? './en/' : '../'}">${t.other}</a></header>
<div class="ask"><div class="intro-h"><h1>${h.h1}</h1><p class="lead">${h.sub}</p></div>
<div class="tool"><label for="msg" class="vh">${t.cL}</label><textarea id="msg" rows="5" maxlength="5000" placeholder="${t.cH}" spellcheck="false" autocomplete="off"></textarea>
<div class="row"><label class="go file" for="shot">${h.shot}</label><input id="shot" class="vh" type="file" accept="image/*"><button class="alt" id="ex" type="button">${t.cEx}</button><button class="alt" id="clear" type="button">${t.cClear}</button></div><p class="priv" id="note" role="status">${h.priv}</p><div id="out" class="out" role="status" hidden></div></div></div>
<div class="vbtns"><button class="quiet" id="watch" type="button">${h.watch}</button><button class="quiet" id="pause" type="button">${t.pause}</button></div><dialog id="film" aria-label="${h.watch}"><video controls playsinline></video><button class="alt" type="button">${h.close}</button></dialog></section>`,
  mid: `<section class="sos" id="emergencia"><h2>${h.eT}</h2><p class="lede">${h.eP}</p><div class="sosgrid"><div class="picks" role="group" aria-label="${h.eT}">${h.e.map(([n], i) => `<button type="button" data-e="${i}" aria-pressed="false">${n}</button>`).join('')}</div><div id="steps" class="steps" aria-live="polite"><p>${h.ePick}</p></div></div>
<div class="record"><div><h3>${h.rT}</h3><p>${h.rP}</p><form id="rec">${Object.entries(h.f).map(([k, l]) => `<label>${l}${k === 'what' ? `<textarea name="${k}" rows="4"></textarea>` : `<input name="${k}" autocomplete="off">`}</label>`).join('')}</form></div>
<div class="says"><h3>${h.msgBank}</h3><p id="bank" class="speech"></p><button class="alt" type="button" data-copy="bank">${h.copy}</button><h3>${h.msgFriends}</h3><p id="friends" class="speech">${h.friends}</p><button class="alt" type="button" data-copy="friends">${h.copy}</button><button class="go" type="button" id="printrec">${h.rPrint}</button></div></div>
<p class="srcs">${h.src} ${h.srcs.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p></section>
<section class="family" id="familia"><h2>${h.fT}</h2><p class="lede">${h.fP}</p><div class="famgrid"><div><h3>${h.fW}</h3><output id="word" aria-live="polite"></output><button class="alt" id="neww" type="button">${h.fNew}</button><ol>${h.fHow.map((x) => `<li>${x}</li>`).join('')}</ol></div>
<div><div class="fridge" id="card"><h3>${h.card.t}</h3><ol>${h.card.l.map((x) => `<li>${x}</li>`).join('')}</ol><p>${h.card.c}<i></i></p></div><p>${h.fCP}</p><button class="go" id="printcard" type="button">${h.print}</button></div></div></section>`,
  install: `<section class="install" id="instalar"><div><h2>${h.iT}</h2><p class="lede">${h.iP}</p><button class="go" id="inst" type="button">${h.iB}</button><p id="instn" role="status"></p></div><dl><dt>${h.iA[0]}</dt><dd>${h.iA[1]}</dd><dt>${h.iI[0]}</dt><dd>${h.iI[1]}</dd></dl></section>`,
});

export function wire({ h, t, lang, el, btn }) {
  const $ = (s) => document.querySelector(s), box = $('#msg'), out = $('#out'), note = $('#note');
  const copy = async (text, b) => { try { await navigator.clipboard.writeText(text); b.textContent = h.copied; } catch { b.textContent = h.copyBad; } setTimeout(() => { b.textContent = h.copy; }, 2200); };
  /* Checker. Pasted text only ever goes in with textContent. */
  function review() {
    const v = box.value; if (!v.trim()) { out.hidden = true; return; }
    const r = check(v), p = el('p', 'quoted'); let at = 0; for (const m of r.marks) { p.append(r.text.slice(at, m.at), el('mark', '', r.text.slice(m.at, m.end))); at = m.end; } p.append(r.text.slice(at));
    const steps = nextSteps(r.ids, h), ask = btn('alt', h.ask, async () => { const text = h.askText(t.lv[r.level], v.trim().slice(0, 600)); try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); ask.textContent = h.copied; } } catch (e) { if (e.name !== 'AbortError') ask.textContent = h.copyBad; } });
    out.className = 'out l' + r.level; out.hidden = false;
    out.replaceChildren(el('h2', '', t.lv[r.level]), el('p', '', t.lvP[r.level]), ...(steps.length ? [el('h3', '', h.todo), el('ol', '', ...steps.map((s) => el('li', '', s)))] : []), ...(r.ids.length ? [el('h3', '', t.signs2), el('ul', '', ...r.ids.map((i) => el('li', '', t.sig[i]))), p] : []), ask);
  }
  let deb; box.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(review, 250); });
  $('#ex').onclick = () => { box.value = t.ex; note.textContent = h.priv; review(); }; $('#clear').onclick = () => { box.value = ''; note.textContent = h.priv; review(); box.focus(); };
  /* Screenshots are read on the device; the reader is loaded only when asked for */
  let job = 0;
  async function readShot(file) {
    const id = ++job; note.textContent = `${h.reading} ${h.first}`; out.hidden = true; let w;
    try {
      const { createWorker } = (await import('tesseract.js')).default, base = new URL(lang === 'en' ? '../ocr/' : './ocr/', location.href.split(/[?#]/)[0]).href;
      w = await createWorker(lang === 'en' ? ['eng'] : ['spa'], 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, workerBlobURL: false, logger: (m) => { if (id === job && m.status === 'recognizing text') note.textContent = `${h.reading} ${Math.round(m.progress * 100)} %`; } });
      const { data } = await w.recognize(file); if (id !== job) return;
      const text = data.text.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim();
      if (text.replace(/[^\p{L}]/gu, '').length < 8) note.textContent = h.shotBad; else { box.value = text.slice(0, 5000); note.textContent = h.shotOk; review(); }
    } catch (e) { console.error(e); if (id === job) note.textContent = h.shotErr; } finally { w?.terminate(); }
  }
  $('#shot').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) readShot(f); });
  box.addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); readShot(f); } });
  /* Emergency steps */
  document.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => {
    document.querySelectorAll('[data-e]').forEach((x) => x.setAttribute('aria-pressed', x === b)); const [name, list] = h.e[+b.dataset.e], n = el('p', 'count'), boxes = list.map((s) => { const i = el('input'); i.type = 'checkbox'; i.onchange = upd; return [i, el('label', '', i, el('span', '', s))]; });
    function upd() { n.textContent = h.done(boxes.filter(([i]) => i.checked).length, boxes.length); } upd(); $('#steps').replaceChildren(el('h3', '', name), el('ol', '', ...boxes.map(([, l]) => el('li', '', l))), n);
    if (innerWidth < 900) $('#steps').scrollIntoView({ block: 'start' });
  }; });
  const form = $('#rec'), data = () => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()])), bank = () => { $('#bank').textContent = h.bank(data()); }; form.addEventListener('submit', (e) => e.preventDefault()); form.addEventListener('input', bank); bank();
  document.querySelectorAll('[data-copy]').forEach((b) => { b.onclick = () => copy($('#' + b.dataset.copy).textContent, b); });
  /* Printing shows only one sheet */
  const sheet = el('div', 'sheet'); document.body.append(sheet); const print = (...k) => { sheet.replaceChildren(...k); window.print(); };
  $('#printrec').onclick = () => { const d = data(); print(el('h1', '', h.rName), ...Object.entries(h.f).flatMap(([k, l]) => [el('h3', '', l), el('p', '', d[k] || '________________________________')]), el('h3', '', h.msgBank), el('p', '', h.bank(d))); };
  $('#printcard').onclick = () => print($('#card').cloneNode(true));
  /* Full film with sound, loaded only on request */
  const dlg = $('#film'), fv = dlg.querySelector('video'); $('#watch').onclick = () => { if (!fv.src) fv.src = new URL(`${lang === 'en' ? '../' : './'}video/film-${lang}.mp4`, location.href.split(/[?#]/)[0]).href; dlg.showModal(); fv.currentTime = 0; fv.play().catch(() => {}); };
  dlg.querySelector('button').onclick = () => dlg.close(); dlg.addEventListener('close', () => fv.pause()); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  /* Secret word: made here with the browser's secure random generator */
  const pick = () => { const n = h.words.length, lim = 65536 - (65536 % n), a = []; while (a.length < 3) { const [x] = crypto.getRandomValues(new Uint16Array(1)); const w = h.words[x % n]; if (x < lim && !a.includes(w)) a.push(w); } $('#word').textContent = a.join(' '); }; $('#neww').onclick = pick; pick();
  /* Install and share target */
  let prompt; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; }); $('#inst').onclick = async () => { if (prompt) { prompt.prompt(); prompt = null; } else $('#instn').textContent = h.iNo; };
  if ('serviceWorker' in navigator && import.meta.env.PROD) { const root = new URL(lang === 'en' ? '../' : './', location.href.split(/[?#]/)[0]); navigator.serviceWorker.register(new URL('sw.js', root), { scope: root.pathname }).catch(console.error); }
  if (new URLSearchParams(location.search).has('shared') && 'caches' in window) (async () => {
    history.replaceState(null, '', location.pathname); const c = await caches.open('shared'), a = await c.match('text'), b = await c.match('image'); await caches.delete('shared');
    if (b) readShot(await b.blob()); else if (a) { box.value = (await a.text()).slice(0, 5000); review(); }
  })();
}
