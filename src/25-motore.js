// MOTORE: le regole dell'app, senza pagina (Buona prassi B31). I contenuti arrivano da LEZIONI (dati/lezioni.js, file generato).
// Parole: lezione (A20) > blocco di esercizi > gruppo (un esercizio, "1.2") > frase. La teoria: lezione > parte > gruppo > sezione.

// ---------- contenuti ----------
let indice = null;   // id della frase -> { frase, gruppo, lezione }
function indiceFrasi() {
  if (!indice) {
    indice = new Map();
    for (const lezione of LEZIONI) for (const blocco of lezione.blocchi) for (const gruppo of blocco.gruppi) for (const frase of gruppo.frasi) indice.set(frase.id, { frase, gruppo, lezione });
  }
  return indice;
}
function lezioneDi(id) { return LEZIONI.find(l => l.id === id) || null; }
function gruppiDi(lezione) { return lezione.blocchi.flatMap(b => b.gruppi); }
function gruppoDi(id) { for (const l of LEZIONI) for (const g of gruppiDi(l)) if (g.id === id) return { gruppo: g, lezione: l }; return null; }
function sezioniDi(lezione) { return lezione.parti.flatMap(p => p.gruppi.flatMap(g => g.sezioni)); }
const TIPI = { gap: 'Gap fill', keyword: 'Key word', rewrite: 'Rewrite', short: 'Short answer' };

// ---------- correzione ----------
// normalizza('  He DOESN\'T know. ') -> 'he does not know': maiuscole, punteggiatura, apostrofi, contrazioni e -ise / -ize non contano
function normalizza(testo) {
  return String(testo || '').toLowerCase().replace(/[\u2018\u2019\u02bc`]/g, '\'').replace(/[\u201c\u201d"]/g, '').replace(/[\u2013\u2014]/g, '-')
    .replace(/\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/\bshan't\b/g, 'shall not')
    .replace(/\blet's\b/g, 'let us').replace(/n't\b/g, ' not').replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will')
    .replace(/(\w{3})iz(e|es|ed|ing|ation)\b/g, '$1is$2')
    .replace(/[.,;:!?]/g, ' ').replace(/\s+/g, ' ').trim();
}
// forme("he's gone") -> anche 'he is gone' e 'he has gone': 's e 'd hanno due letture, e vanno bene tutte e due
function forme(testo) {
  const base = normalizza(testo), tutte = new Set();
  for (const s of ['\'s', ' is', ' has']) for (const d of ['\'d', ' had', ' would']) tutte.add(base.replace(/'s\b/g, s).replace(/'d\b/g, d).trim());
  return tutte;
}
function accetta(risposta, varianti) {
  if (normalizza(risposta) === '') return false;
  const mie = forme(risposta);
  return varianti.some(v => [...forme(v)].some(f => mie.has(f)));
}

// correggi(frase, ['whereas']) -> { esito: 'ok' | 'no' | 'vedi', spazi: [true], versione }
// 'vedi': la riscrittura non coincide con la chiave, ma un altro ordine può essere giusto, quindi decide chi studia.
// Le frasi con doppia chiave hanno una risposta in più, dopo quelle degli spazi: l'altra versione della frase. Lasciata vuota non conta.
function correggi(frase, risposte) {
  const spazi = frase.chiavi.map((varianti, i) => accetta(risposte[i], varianti));
  if (!spazi.every(Boolean)) return { esito: frase.tipo === 'rewrite' && normalizza(risposte[0]) !== '' ? 'vedi' : 'no', spazi };
  if (!frase.versione) return { esito: 'ok', spazi };
  const altra = risposte[frase.chiavi.length];
  const versione = normalizza(altra) === '' ? 'vuota' : accetta(altra, frase.chiaviVersione) ? 'ok' : 'vedi';
  return { esito: versione === 'vedi' ? 'vedi' : 'ok', spazi, versione };
}

// confronta('tua frase', 'chiave') -> { tua: [{ p, ok }], chiave: [{ p, ok }] }: parola per parola, ok = presente in tutte e due nello stesso ordine
function confronta(tua, chiave) {
  const a = String(tua || '').split(/\s+/).filter(Boolean), b = String(chiave || '').split(/\s+/).filter(Boolean);
  const na = a.map(normalizza), nb = b.map(normalizza), n = a.length, m = b.length, t = [];
  for (let x = 0; x <= n; x++) t.push(new Array(m + 1).fill(0));
  for (let x = n - 1; x >= 0; x--) for (let y = m - 1; y >= 0; y--) t[x][y] = na[x] === nb[y] ? t[x + 1][y + 1] + 1 : Math.max(t[x + 1][y], t[x][y + 1]);
  const ina = a.map(() => false), inb = b.map(() => false);
  for (let x = 0, y = 0; x < n && y < m;) {
    if (na[x] === nb[y]) { ina[x] = inb[y] = true; x++; y++; } else if (t[x + 1][y] >= t[x][y + 1]) x++; else y++;
  }
  return { tua: a.map((p, i) => ({ p, ok: ina[i] })), chiave: b.map((p, i) => ({ p, ok: inb[i] })) };
}

// ---------- esiti, errori, avanzamento ----------
// dati.esiti[id] = { e: 1 giusta | 0 sbagliata, t }: vale l'ultimo esito. dati.segni[id] = { s: 1 | 0, t }: "To review".
// dati.letti[idSezione] = { s: 1 | 0, t }: sezione letta.
// Errori da rivedere: ultima risposta sbagliata, oppure segnata. Una risposta giusta in ripasso toglie anche il segno.
function registra(dati, id, giusta, { ripasso = false, quando = Date.now() } = {}) {
  dati.esiti[id] = { e: giusta ? 1 : 0, t: quando };
  if (giusta && ripasso && dati.segni[id] && dati.segni[id].s) dati.segni[id] = { s: 0, t: quando };
}
function segna(dati, id, acceso, quando = Date.now()) { dati.segni[id] = { s: acceso ? 1 : 0, t: quando }; }
function segnata(dati, id) { return !!(dati.segni[id] && dati.segni[id].s); }
function leggi(dati, idSezione, letta, quando = Date.now()) { dati.letti[idSezione] = { s: letta ? 1 : 0, t: quando }; }
function letta(dati, idSezione) { return !!(dati.letti[idSezione] && dati.letti[idSezione].s); }
function daRivedere(dati) {
  return [...indiceFrasi().keys()].filter(id => (dati.esiti[id] && dati.esiti[id].e === 0) || segnata(dati, id));
}
function contaGruppo(dati, gruppo) {
  const fatte = gruppo.frasi.filter(f => dati.esiti[f.id]);
  return { frasi: gruppo.frasi.length, fatte: fatte.length, giuste: fatte.filter(f => dati.esiti[f.id].e === 1).length };
}
function avanzamento(dati, lezione) {
  const sezioni = sezioniDi(lezione), frasi = gruppiDi(lezione).flatMap(g => g.frasi);
  const lette = sezioni.filter(s => letta(dati, s.id)).length, giuste = frasi.filter(f => dati.esiti[f.id] && dati.esiti[f.id].e === 1).length;
  const fatte = frasi.filter(f => dati.esiti[f.id]).length;
  const stato = lette === sezioni.length && giuste === frasi.length ? 'Completed' : lette + fatte > 0 ? 'In progress' : 'To start';
  return { sezioni: sezioni.length, lette, frasi: frasi.length, giuste, fatte, stato };
}

// estrai(20, { lezioni: ['A20'], tipi: ['gap'] }, casuale) -> id delle frasi di una sessione mista, senza ripetizioni. Elenco vuoto o assente = tutto
function estrai(quante, { lezioni = [], tipi = [] } = {}, casuale = Math.random) {
  const adatte = [...indiceFrasi().values()].filter(v => (!lezioni.length || lezioni.includes(v.lezione.id)) && (!tipi.length || tipi.includes(v.frase.tipo))).map(v => v.frase.id);
  for (let i = adatte.length - 1; i > 0; i--) { const j = Math.floor(casuale() * (i + 1)); [adatte[i], adatte[j]] = [adatte[j], adatte[i]]; }
  return adatte.slice(0, quante);
}

// ---------- parole: vocaboli, pronunce, verbi irregolari di tutte le lezioni ----------
let raccolta = null;   // { words: [...], sounds: [...], verbs: [...] }, in ordine alfabetico
function raccoltaParole() {
  return raccolta || (raccolta = { words: PAROLE, verbs: VERBI.map(([v1, v2, v3, lez]) => ({ p: v1, v: [v1, v2, v3], lez })) });
}
// cercaParole('words', 'down', 'A01') -> le voci che contengono il testo (parola, significati, sinonimi, varietà, forme) in quella lezione ('' = tutte)
function cercaParole(quali, testo, lezione) {
  const t = String(testo || '').trim().toLowerCase();
  const testi = v => v.v || [v.p, ...v.suoni.map(s => s[0]), ...v.sensi.flatMap(s => [s.p, s.def, s.sin])];
  return raccoltaParole()[quali].filter(v => (!lezione || v.lez.includes(lezione)) && (!t || testi(v).some(x => x && x.toLowerCase().includes(t))));
}
