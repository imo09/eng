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

// ---------- la linea: numeri delle lezioni, lezione di oggi, prossima regola ----------
// Le lezioni si contano da 1 a 19 solo a vista, nell'ordine di LEZIONI: i codici (A01, A09-10...) restano l'identità di frasi e sezioni.
function numeroLezione(lezione) { return LEZIONI.indexOf(lezione) + 1; }
function nomeLezione(lezione) { return numeroLezione(lezione) + ' ' + lezione.titolo; }
// La lezione di oggi: quella aperta o scelta per ultima (dati.imp.lezione); se manca, la prima non ancora finita; se sono finite tutte, la prima.
function lezioneDiOggi(dati) {
  return lezioneDi(dati.imp && dati.imp.lezione) || LEZIONI.find(l => avanzamento(dati, l).stato !== 'Completed') || LEZIONI[0];
}
// la prima regola non ancora letta, nell'ordine in cui la lezione le mostra; null quando sono lette tutte
function prossimaRegola(dati, lezione) { return sezioniDi(lezione).find(s => !letta(dati, s.id)) || null; }
// nomeSezione(lezione, sezione) -> { n, titolo }: una sezione senza titolo prende quello del suo gruppo ("3.1 Vocabulary")
function nomeSezione(lezione, sezione) {
  if (sezione.titolo) return { n: sezione.n || '', titolo: sezione.titolo };
  const gruppo = lezione.parti.flatMap(p => p.gruppi).find(g => g.sezioni.includes(sezione)), m = /^(\d+(?:\.\d+)*)\s+(.*)$/.exec(gruppo ? gruppo.titolo : '');
  return m ? { n: m[1], titolo: m[2] } : { n: '', titolo: gruppo ? gruppo.titolo : sezione.id };
}

// ---------- Try, Decide, rimandi: i dati di tools/prove/<lezione>.json, che la build unisce in PROVE ----------
// PROVE[lezione] = { regole: { idSezione: { frasi: [[idFrase, indizio]], via } }, esercizi: { idGruppo: idSezione }, albero }
// Una lezione senza il suo file non ha Try né Decide, e le sue frasi non hanno rimando: il resto funziona lo stesso.
function proveDi(idLezione) { return (typeof PROVE !== 'undefined' && PROVE[idLezione]) || {}; }
// le frasi di Try di una regola: [{ voce, indizio }], solo quelle che esistono ancora nei contenuti
function frasiDiProva(idLezione, idSezione) {
  const r = (proveDi(idLezione).regole || {})[idSezione];
  return r ? r.frasi.map(([id, indizio]) => ({ voce: indiceFrasi().get(id), indizio })).filter(x => x.voce) : [];
}
let agganci = null;   // id della frase -> { sezione, indizio, via }
// aggancio(idFrase) -> { lezione, sezione, indizio, via }: la regola a cui la frase rimanda. Prima la tabella delle regole (con l'indizio
// da segnare e, dove l'albero vale, il percorso); altrimenti la regola del suo esercizio, senza indizio. null se non si conosce.
function aggancio(idFrase) {
  if (!agganci) {
    agganci = new Map();
    for (const l of LEZIONI) for (const [sezione, r] of Object.entries(proveDi(l.id).regole || {})) for (const [id, indizio] of r.frasi) agganci.set(id, { sezione, indizio, via: r.via || null });
  }
  const voce = indiceFrasi().get(idFrase);
  if (!voce) return null;
  const a = agganci.get(idFrase) || { sezione: (proveDi(voce.lezione.id).esercizi || {})[voce.gruppo.id], indizio: null, via: null };
  const sezione = sezioniDi(voce.lezione).find(s => s.id === a.sezione);
  return sezione ? { lezione: voce.lezione, sezione, indizio: a.indizio, via: a.via } : null;
}
// percorri(albero, ['no', 'yes']) -> { passi: [{ id, testo, risposta }], domanda, esito }
// Segue le risposte dalla prima domanda: "domanda" è quella a cui si è arrivati e che aspetta risposta, "esito" il capolinea raggiunto.
// Una risposta che non è yes o no, o che arriva dopo un capolinea, ferma il percorso lì.
function percorri(albero, risposte = []) {
  const passi = [];
  let domanda = albero && albero.domande[0] || null, esito = null;
  for (const risposta of risposte) {
    if (!domanda || (risposta !== 'yes' && risposta !== 'no')) break;
    passi.push({ id: domanda.id, testo: domanda.testo, risposta });
    const dopo = domanda[risposta];
    if (typeof dopo === 'string') domanda = albero.domande.find(q => q.id === dopo) || null;
    else { esito = dopo; domanda = null; }
  }
  return { passi, domanda, esito };
}

// ---------- tasti delle risposte: solo dove l'insieme è chiuso ----------
// tastiPer(frase) -> ['a', 'an', 'the', 'Ø'] per gli spazi che vogliono un articolo, le scelte scritte nella frase per il tipo short
// ("the / a / Ø" in corsivo), altrimenti null: lì si scrive.
const ARTICOLI = ['a', 'an', 'the', '\u00d8'];
function tastiPer(frase) {
  const scelte = frase.tipo === 'short' && /<em>([^<]* \/ [^<]*)<\/em>/.exec(frase.fonte || '');
  // una frase con due scelte ha una chiave composta ("a dog... a cat"): lì un tasto solo non basta, e si scrive
  if (scelte) { const tasti = scelte[1].split(' / ').map(s => s.trim()).filter(Boolean); return tasti.some(x => accetta(x, frase.chiavi[0])) ? tasti : null; }
  if (frase.tipo !== 'gap' || frase.versione) return null;
  // ogni spazio vuole un articolo (o nessuno, scritto \u00d8): un trattino da solo, come nelle preposizioni, non basta a dire che l'insieme è questo
  const articolo = k => ARTICOLI.includes(k.toLowerCase()) || k === '\u00d8';
  return frase.chiavi.every(varianti => varianti.some(articolo) && varianti.every(k => articolo(k) || k === '-')) ? ARTICOLI : null;
}

// ---------- sessioni: dieci frasi di una lezione, ripasso ----------
function mescola(elenco, casuale = Math.random) {
  const a = [...elenco];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(casuale() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// dieciFrasi(dati, lezione) -> id di dieci frasi della lezione: prima quelle mai provate, poi le altre; in ordine casuale dentro ogni parte
function dieciFrasi(dati, lezione, quante = 10, casuale = Math.random) {
  const tutte = gruppiDi(lezione).flatMap(g => g.frasi.map(f => f.id));
  return [...mescola(tutte.filter(id => !dati.esiti[id]), casuale), ...mescola(tutte.filter(id => dati.esiti[id]), casuale)].slice(0, quante);
}
// Ripasso: mai programmato, nessuna scadenza. Le frasi da rivedere (al massimo 8) più qualche frase giusta, sempre in minoranza:
// circa una ogni tre, da 1 a 3, e nessuna se non c'è niente da rivedere.
function quoteRipasso(daRivedere, giuste) {
  const s = Math.min(8, daRivedere);
  return { s, g: s ? Math.min(giuste, Math.max(1, Math.round(s / 3)), 3) : 0 };
}
// le frasi giuste che possono entrare in un ripasso: ultima risposta giusta e nessun segno "To review"
function giusteDi(dati) { return [...indiceFrasi().keys()].filter(id => dati.esiti[id] && dati.esiti[id].e === 1 && !segnata(dati, id)); }
function quoteDi(dati) { return quoteRipasso(daRivedere(dati).length, giusteDi(dati).length); }
// componiRipasso(dati) -> gli id di una sessione di ripasso, mescolati: chi studia non sa quali sono le giuste.
// Le giuste si prendono prima dalle stesse lezioni delle frasi da rivedere, così il ripasso resta sullo stesso argomento.
function componiRipasso(dati, casuale = Math.random) {
  const rivedi = daRivedere(dati), giuste = giusteDi(dati), q = quoteRipasso(rivedi.length, giuste.length);
  const scelte = mescola(rivedi, casuale).slice(0, q.s), lezioni = new Set(scelte.map(id => indiceFrasi().get(id).lezione.id));
  const vicine = mescola(giuste.filter(id => lezioni.has(indiceFrasi().get(id).lezione.id)), casuale), lontane = mescola(giuste.filter(id => !lezioni.has(indiceFrasi().get(id).lezione.id)), casuale);
  return mescola([...scelte, ...[...vicine, ...lontane].slice(0, q.g)], casuale);
}
