// Rule-based checker. Runs in the page; never sends the text anywhere.
const B = '(?<![\\p{L}\\p{N}])', E = '(?![\\p{L}\\p{N}])';
const w = (s) => new RegExp(`${B}(?:${s})${E}`, 'giu');
const RULES = [
  ['code', 3, w('(?:(?:p[aá]sa|manda|env[ií]a|reenv[ií]a|comparte|dicta|da|di)(?:me|nos|melo|rme|noslo)?|me (?:pasas|mandas|env[ií]as|das|lo pasas|lo mandas)|send|give|tell|share|forward|read)[^.!?\\n]{0,45}(?:c[oó]digos?|codes?|pin|otp|contraseñas?|claves?|passwords?)|(?:c[oó]digo|code)[^.\\n]{0,45}[.?!]?\\s*[¿]?(?:me lo (?:pasas|mandas|env[ií]as|reenv[ií]as)|p[aá]samelo|can you (?:send|forward) it)')],
  ['gift', 3, w('tarjetas? de regalo|gift ?cards?|bitcoins?|cripto(?:monedas?)?|crypto|usdt')],
  ['remote', 3, w('anydesk|teamviewer|(?:instala|descarga|install|download)[^.\\n]{0,30}(?:apk|aplicaci[oó]n de soporte|support app|remote access)|[\\w-]+\\.apk')],
  ['pay', 2, w('pr[eé]sta(?:me|s|rme)?[^.\\n]{0,20}\\d+|(?:transfiere|transfi[eé]re(?:me|nos)|deposita|deposit[ae]s|dep[oó]sito|deposite|pague|paga|pagar|pago pendiente|env[ií]ame dinero|send me money|(?:me|nos) (?:pod[ií]as |puedes |podr[ií]as )?(?:transf(?:ieras|ieres|erir)|deposit(?:es|as|ar)|env[ií](?:es|as|ar)|mand(?:es|as|ar)|prest(?:es|as|ar)|pas(?:es|as|ar))|(?:puedes |podr[ií]as )?(?:transferir|depositar|enviar|mandar|prestar|pasar)(?:me|nos)|m[aá]nda(?:me|nos)|env[ií]a(?:me|nos)|yappea(?:me|nos)?|yapp[eé]ame|send (?:me|us)|wire|transfer|deposit|pay|lend me|unpaid fee)(?![\\p{L}\\p{N}])[^.\\n]{0,40}(?:[$€£]\\s?\\d[\\d.,]*|\\d+ ?(?:d[oó]lares|dollars|usd|euros))|pago pendiente|unpaid fee')],
  ['number', 2, w('(?:este es )?mi (?:nuevo n[uú]mero|n[uú]mero nuevo)|(?:guarda|cambi[eé] de) (?:este )?n[uú]mero|my new number|(?:save this|changed my) number|new phone number')],
  ['secret', 2, w('no (?:se )?lo (?:comentes|cuentes|digas)[^.\\n]{0,25}|no le digas a nadie|es un secreto|don[’\']?t (?:tell|mention)[^.\\n]{0,25}|keep (?:it|this) (?:a )?secret|between us')],
  ['threat', 2, w('(?:cuenta|tarjeta|acceso|account|card|access)[^.\\n]{0,30}(?:bloquead[ao]|suspendid[ao]|cancelad[ao]|blocked|suspended|locked)|(?:ser[aá]|will be) (?:devuelto|suspendid[ao]|cancelad[ao]|bloquead[ao]|returned|suspended|blocked|closed)|(?:multa|orden de arresto|acciones legales|arrest warrant|legal action)')],
  ['prize', 2, w('(?:has|ha) ganado|ganaste|ganador(?:a)?|premio|felicidades[^.\\n]{0,30}(?:selecciona|gana)\\w*|you(?:[’\']ve| have)? won|winner|prize|claim your')],
  ['easy', 2, w('[$€£]\\s?\\d[\\d.,]* (?:al d[ií]a|diarios|por hora|a day|per day|daily|an hour)|sin (?:experiencia|entrevista)|no (?:experience|interview)|ganancias? garantizadas?|guaranteed (?:returns?|profits?)')],
  ['data', 2, w('(?:confirm(?:a|e|ar)|verifi(?:ca|que|car)|actuali(?:za|ce|zar)|ingres(?:a|e|ar)|confirm|verify|update|enter)[^.\\n]{0,30}(?:datos|cuenta|identidad|tarjeta|c[eé]dula|details|account|identity|card|information)|cvv')],
  ['rush', 1, w('urgente(?:mente)?|ap[uú]rate|de inmediato|inmediatamente|ahora mismo|ya mismo|hoy mismo|[uú]ltim[ao] (?:aviso|oportunidad)|(?:vence|caduca|expira|cierran) en[^.\\n]{0,15}|si no paga hoy|en \\d+ (?:minutos|horas)|urgent(?:ly)?|hurry|immediately|right now|final notice|last chance|expires? in[^.\\n]{0,15}|(?:within|in) \\d+ (?:minutes|hours)|if you don[’\']?t pay today')],
];
const NEG = /(?:\bno|\bnunca|\bjam[aá]s|\bnever|don[’']?t|\bdo not|\bnadie|won[’']?t|\bnot)\s+(?:\p{L}+\s+){0,3}$/iu;
const URL_RE = /(?:https?:\/\/)?(?:[\p{L}\p{N}-]+\.)+[\p{L}]{2,}(?:\/[^\s]*)?|https?:\/\/\d{1,3}(?:\.\d{1,3}){3}[^\s]*/giu;
const SHORT = /^(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|cutt\.ly|rebrand\.ly|shorturl\.at|ow\.ly|rb\.gy)$/i;
const CHEAP = /\.(?:top|xyz|click|icu|cfd|sbs|shop|online|site|live|buzz|example)$/i;

function link(u) {
  const host = u.replace(/^https?:\/\//i, '').split(/[/?#:]/)[0];
  if (/^\d+(\.\d+){3}$/.test(host) || /^http:/i.test(u) || SHORT.test(host) || CHEAP.test(host) || /xn--/i.test(host) || /[^\x00-\x7f]/.test(host) || host.split('-').length > 2 || host.split('.').length > 4) return 3;
  return 1;
}
export function check(text) {
  const t = String(text).slice(0, 5000), hits = [];
  for (const [id, weight, re] of RULES) for (const m of t.matchAll(re)) {
    if (['code', 'pay', 'data', 'remote'].includes(id) && NEG.test(t.slice(Math.max(0, m.index - 40), m.index))) continue;
    hits.push({ id, weight, at: m.index, end: m.index + m[0].length });
  }
  for (const m of t.matchAll(URL_RE)) {
    const raw = m[0].replace(/[.,;:!?)]+$/, ''), before = t[m.index - 1];
    if (before === '@' || (!/^https?:|\//i.test(raw) && !/\.(?:com|net|org|info|app|pa|es|co|io|mx|us|link|top|xyz|click|icu|cfd|sbs|shop|online|site|live|buzz|example|ly|gd|gle)$/i.test(raw))) continue;
    const s = link(raw); hits.push({ id: s === 3 ? 'oddlink' : 'link', weight: s, at: m.index, end: m.index + raw.length });
  }
  const ids = [...new Set(hits.map((h) => h.id))], score = ids.reduce((a, id) => a + Math.max(...hits.filter((h) => h.id === id).map((h) => h.weight)), 0);
  // Non-overlapping ranges for highlighting, heaviest first
  const marks = []; for (const h of [...hits].sort((a, b) => b.weight - a.weight || a.at - b.at)) if (!marks.some((m) => h.at < m.end && h.end > m.at)) marks.push(h);
  marks.sort((a, b) => a.at - b.at);
  return { level: score === 0 ? 0 : score < 3 ? 1 : 2, ids, marks, text: t };
}
