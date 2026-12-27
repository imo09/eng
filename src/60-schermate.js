// SCHERMATE DELL'APP: Progress, Study, Words, Practice, un esercizio (gruppo di frasi), una sessione (mista o di ripasso).
// Una schermata è una funzione che restituisce gli elementi da mostrare; dopo ogni modifica: salva() e disegna().
// Telefono: una frase alla volta. Tablet e schermi larghi: l'intero gruppo di frasi.

Object.assign(ICONE, {
  progressi: 'M5 20V10M12 20V4M19 20v-7',
  studio: 'M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5m0-13c2-1.5 5-2 8-1.5v13c-3-.5-6 0-8 1.5m0-13v13',
  pratica: 'M4 20l1-4L16 5l3 3L8 19l-4 1ZM14 7l3 3',
  giusto: 'M5 12.5l4.5 4.5L19 7.5', sbagliato: 'M6 6l12 12M18 6L6 18', confronto: 'M4 8h16M4 16h10',
  parole: 'M5 4.5h12.5a1.5 1.5 0 0 1 1.5 1.5v13.5H7a2 2 0 0 1-2-2ZM5 17.5a2 2 0 0 1 2-2h12M9 8h6M9 11h4',
  mescola: 'M4 7h3.5l9 10H20M4 17h3.5l2.7-3M13.8 10l2.7-3H20M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5', ripasso: 'M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4h-4',
  avanti: 'M5 12h13.5M13 6.5l5.5 5.5l-5.5 5.5', vuoto: 'M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 0 0 0-15Z', meta: 'M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 0 0 0-15ZM12 8.2a3.8 3.8 0 0 1 0 7.6Z',
  fatto: 'M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 0 0 0-15ZM8.5 12.2l2.5 2.5l4.5-5', perche: 'M9 18h6M10 21h4M9 15.5a6 6 0 1 1 6 0v.5H9Z', segno: 'M7 4.5h10v15l-5-3.8l-5 3.8Z',
  lezioni: 'M4.5 6h15M4.5 12h15M4.5 18h9', tipi: 'M5 5h6v6H5ZM14 5h5v6h-5ZM5 14h6v5H5ZM14 14h5v5h-5Z',
  tema: 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16ZM12 4v16M12 8h6.9M12 12h8M12 16h6.9', dati: 'M5 6.5c0-1.4 3.1-2.5 7-2.5s7 1.1 7 2.5s-3.1 2.5-7 2.5s-7-1.1-7-2.5ZM5 6.5v11c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-11M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5',
  sync: 'M7 18.5a4.3 4.3 0 0 1-.5-8.6a5.7 5.7 0 0 1 11 1.1a3.8 3.8 0 0 1-.3 7.5ZM12 16v-5M9.8 13l2.2-2.2l2.2 2.2'
});
for (const [id, nome] of [['nav-progressi', 'progressi'], ['nav-studio', 'studio'], ['nav-pratica', 'pratica']]) document.getElementById(id).prepend(icona(nome));

// da 700 px (tablet, anche in verticale) si vede tutto il gruppo di frasi; da 900 px c'è posto anche per l'elenco dei gruppi a lato
const insieme = () => innerWidth >= 700, largo = () => innerWidth >= 900;
let misuraDiPrima = [insieme(), largo()].join();
addEventListener('resize', () => { const ora = [insieme(), largo()].join(); if (ora !== misuraDiPrima) { misuraDiPrima = ora; if (D) disegna(); } });

// bollo('fatto', 'ok'): un'icona su un quadratino tenue. Pochi toni, ognuno con un significato: ok fatto, tinta in corso, no da rivedere, nessuno da iniziare
const bollo = (nome, tono) => el('span.bollo' + (tono ? '.' + tono : ''), {}, icona(nome));
function conSegno(nome, sezione, tono = 'tinta') { sezione.firstChild.prepend(bollo(nome, tono)); return sezione; }
const segnoDi = (parte, tutto) => parte >= tutto ? ['fatto', 'ok'] : parte ? ['meta', 'tinta'] : ['vuoto', ''];
const segnoStato = { 'Completed': ['fatto', 'ok'], 'In progress': ['meta', 'tinta'], 'To start': ['vuoto', ''] };
const conStato = ([nome, tono], sezione) => conSegno(nome, sezione, tono);

const misura = (parte, tutto, etichetta) => el('progress', { value: parte, max: Math.max(tutto, 1), 'aria-label': etichetta });
function pezzo(tag, html) { const d = el(tag); d.innerHTML = html; return d; }   // solo per i contenuti di dati/lezioni.js, ripuliti dal generatore
function teoria(html) { const d = pezzo('div.teoria', html); d.lang = 'en-GB'; return d; }

// pigra(...): come sezione(), ma il contenuto nasce solo quando si apre. Con diciassette lezioni la pagina resta leggera.
function pigra(nome, titolo, riassunto, contenuto) {
  const corpo = el('div.sezione-corpo');
  const riempi = () => { if (!corpo.firstChild) corpo.append(...contenuto().flat(2).filter(Boolean)); };
  if (sezioniAperte.has(nome)) riempi();
  return el('details.sezione.scheda.corta', { id: nome, open: sezioniAperte.has(nome), ontoggle: e => { if (e.target !== e.currentTarget) return; if (e.target.open) { sezioniAperte.add(nome); riempi(); } else sezioniAperte.delete(nome); } },
    el('summary', {}, el('span.sezione-titolo', { testo: titolo }), el('span.sezione-riassunto', { testo: riassunto }), icona('freccia')), corpo);
}
// scegli(...): un menu del sistema, che sul telefono occupa una riga sola anche con molte voci
function scegli(id, etichetta, voci, attuale, alCambio) {
  return el('select.casella', { id, 'aria-label': etichetta, onchange: e => alCambio(e.target.value) }, voci.map(([valore, testo]) => el('option', { value: valore, selected: valore === attuale, testo })));
}
const nomeLezione = l => l.id + ' ' + l.titolo;

// Elenchi di lezioni: prima quelle in corso e la prossima da iniziare, poi "N more lessons" (R8)
const PRIME = 5;
let tutteLezioni = false;
function lezioniInVista(conti) {
  if (tutteLezioni) return LEZIONI;
  const inCorso = LEZIONI.filter((l, i) => conti[i].stato === 'In progress'), daIniziare = LEZIONI.filter((l, i) => conti[i].stato === 'To start');
  const scelte = [...inCorso, ...daIniziare, ...LEZIONI].slice(0, Math.max(PRIME, inCorso.length));
  return LEZIONI.filter(l => scelte.includes(l));
}
function altreLezioni(viste) {
  return (tutteLezioni || viste.length < LEZIONI.length) && el('button.btn', { type: 'button', id: 'altre-lezioni', testo: tutteLezioni ? 'Fewer lessons' : conta(LEZIONI.length - viste.length, 'more lesson', 'more lessons'),
    onclick: () => { tutteLezioni = !tutteLezioni; disegna(); } });
}

// ---------- Progress ----------
let pista = 'grammar';
function vistaProgressi() {
  const scelta = segmenti('pista', 'Track', [['grammar', 'Grammar'], ['ielts', 'IELTS']], pista, v => { pista = v; disegna(); });
  if (pista === 'ielts') return [scelta, el('section.scheda.blocco', {}, bollo('lezioni', 'tinta'), el('p.risposta', { testo: 'Coming next' }), el('p.tenue', { testo: 'The exam track arrives when its lessons are ready.' }))];
  const conti = LEZIONI.map(l => avanzamento(D, l)), somma = k => conti.reduce((s, a) => s + a[k], 0), errori = daRivedere(D).length;
  const prossima = lezioneDi(D.imp.lezione) || LEZIONI[Math.max(0, conti.findIndex(a => a.stato !== 'Completed'))], viste = lezioniInVista(conti);
  return [scelta,
    el('section.scheda.blocco.quadro', {},
      el('p.risposta', {}, el('span.mono', { testo: somma('giuste') + ' / ' + somma('frasi') }), ' sentences right'),
      misura(somma('giuste'), somma('frasi'), 'All sentences right'),
      el('p.tenue', {}, el('span.mono', { testo: somma('lette') + ' / ' + somma('sezioni') }), ' sections read'),
      misura(somma('lette'), somma('sezioni'), 'All sections read')),
    el('a.btn.principale', { id: 'continua', href: '#study/' + prossima.id }, el('span', { testo: 'Continue: ' + nomeLezione(prossima) }), icona('avanti')),
    errori > 0 && el('a.btn.tra.errori', { id: 'errori', href: '#practice' }, bollo('ripasso', 'no'), el('span.cresce', { testo: 'Mistakes to review' }), el('span.mono.no', { testo: errori })),
    ...viste.map(l => { const c = conti[LEZIONI.indexOf(l)]; return conStato(segnoStato[c.stato], pigra('lez-' + l.id, nomeLezione(l), c.stato, () => [
      el('ul.elenco.misure', {},
        el('li', {}, el('span.fisso', { testo: 'Study' }), misura(c.lette, c.sezioni, 'Sections read'), el('span.mono', { testo: c.lette + '/' + c.sezioni })),
        el('li', {}, el('span.fisso', { testo: 'Practice' }), misura(c.giuste, c.frasi, 'Sentences right'), el('span.mono', { testo: c.giuste + '/' + c.frasi }))),
      el('div.azioni', {}, el('a.btn', { href: '#study/' + l.id }, icona('studio'), 'Study'), el('a.btn', { href: '#practice/' + l.id }, icona('pratica'), 'Practise'))])); }),
    altreLezioni(viste)];
}

// ---------- Study: la teoria di una lezione; la parte finale "Words and sounds" sta fra le regole e gli esercizi ----------
const studioAperto = new Set();
const lezioneStudio = chiave => lezioneDi((chiave || '').split('/')[0]) || lezioneDi(D.imp.lezione) || LEZIONI[0];
function vistaStudio(chiave) {
  const lezione = lezioneStudio(chiave), meta = (chiave || '').split('/')[1], breve = D.imp.lettura === 'short' && !meta;
  if (D.imp.lezione !== lezione.id) { D.imp.lezione = lezione.id; salva(); }   // la prossima volta si riparte da qui
  const riassunto = lezione.parti.find(p => p.html), regole = lezione.parti.filter(p => p.gruppi.length), nome = g => 'st-' + lezione.id + '-' + g.id;
  if (meta) for (const g of regole.flatMap(p => p.gruppi)) if (g.sezioni.some(s => s.id === meta)) sezioniAperte.add(nome(g));
  if (!studioAperto.has(lezione.id)) {   // alla prima apertura si apre il primo gruppo con sezioni ancora da leggere
    studioAperto.add(lezione.id);
    const gruppi = regole.flatMap(p => p.gruppi), primo = gruppi.find(g => g.sezioni.some(s => !letta(D, s.id))) || gruppi[0];
    if (primo && !meta) sezioniAperte.add(nome(primo));
  }
  const sezioneTeoria = s => el('section.sez', { id: s.id },
    s.titolo && el('h3', {}, s.n && el('span.mono', { testo: s.n + ' ' }), s.titolo),
    teoria(s.html),
    el('button.btn.letta', { type: 'button', id: 'letta-' + s.id, 'aria-pressed': String(letta(D, s.id)), onclick: () => { leggi(D, s.id, !letta(D, s.id)); poi(); } }, icona('giusto'), el('span', { testo: 'Read' })));
  return [
    el('div.scelta-lezione', {}, scegli('scelta-lezione', 'Lesson', LEZIONI.map(l => [l.id, nomeLezione(l)]), lezione.id, v => { location.hash = '#study/' + v; }), el('a.btn', { id: 'apri-parole', href: '#words' }, icona('parole'), 'Words')),
    segmenti('lettura', 'Reading mode', [['short', 'In short'], ['full', 'Full']], breve ? 'short' : 'full', v => { imposta('lettura', v); if (meta) location.hash = '#study/' + lezione.id; }),
    el('p.colori.teoria', {}, lezione.colori.map(([parola, classe]) => el('span.' + classe, { testo: parola }))),
    breve ? el('section.scheda.blocco', {}, teoria(riassunto ? riassunto.html : ''))
      : regole.flatMap(p => [regole.length > 1 && el('h2.parte', { testo: p.titolo }),
        ...p.gruppi.map(g => { const lette = g.sezioni.filter(s => letta(D, s.id)).length; return conStato(segnoDi(lette, g.sezioni.length), pigra(nome(g), g.titolo, lette + '/' + g.sezioni.length + ' read', () => [g.intro && teoria(g.intro), ...g.sezioni.map(sezioneTeoria)])); })]),
    el('a.btn.principale', { id: 'pratica-lezione', href: '#practice/' + lezione.id }, icona('pratica'), 'Practise this lesson')
  ].flat();
}

// ---------- Words: le parole di tutte le lezioni, ognuna una volta sola con suoni e significati insieme, e i verbi irregolari; con ricerca ----------
const parole = { quali: 'words', testo: '', lezione: '' };
function rigaParola(v) {
  if (v.v) return el('li.verbo', {}, v.v.map((x, i) => el(i ? 'span' : 'b', { testo: x })));
  return el('li.parola', { lang: 'en-GB' }, el('div.parola-testa', {}, el('b.cresce', { testo: v.p }), lezioniDellaParola(v)), schedaParola(v));
}
function vistaParole() {
  const elenco = el('div', { id: 'elenco-parole' });
  const riempi = () => {
    const trovate = cercaParole(parole.quali, parole.testo, parole.lezione);
    elenco.replaceChildren(trovate.length ? el('section.scheda.blocco', {}, el('p.tenue', { testo: conta(trovate.length, 'entry', 'entries') + (parole.quali === 'verbs' ? ': base form, past simple, past participle' : '') }), el('ul.elenco', {}, trovate.map(rigaParola)))
      : el('section.scheda.blocco', {}, el('p', { testo: 'Nothing found. Try another word or choose all lessons.' })));
  };
  const cambia = (k, v) => { parole[k] = v; disegna(); };
  riempi();
  return [
    segmenti('parole', 'List', [['words', 'Words and sounds'], ['verbs', 'Irregular verbs']], parole.quali, v => cambia('quali', v)),
    el('div.scelta-lezione', {},
      el('input.casella', { type: 'search', id: 'cerca', 'aria-label': 'Search', placeholder: 'Search', value: parole.testo, autocomplete: 'off', autocapitalize: 'none', oninput: e => { parole.testo = e.target.value; riempi(); } }),
      scegli('lezione-parole', 'Lesson', [['', 'All lessons'], ...LEZIONI.map(l => [l.id, nomeLezione(l)])], parole.lezione, v => cambia('lezione', v))),
    elenco];
}

// ---------- Practice ----------
// nessuna scelta = tutto: si tocca solo ciò che si vuole
const mista = { quante: 20, tipi: new Set(), lezioni: new Set() };
const riassuntoTipi = () => mista.tipi.size ? [...mista.tipi].map(t => TIPI[t]).join(', ') : 'All';
const riassuntoLezioni = () => mista.lezioni.size ? LEZIONI.filter(l => mista.lezioni.has(l.id)).map(l => l.id).join(', ') : 'All';
function riassuntoMista() {
  return mista.quante + ' sentences' + (mista.lezioni.size ? ', ' + conta(mista.lezioni.size, 'lesson', 'lessons') : '') + (mista.tipi.size ? ', ' + conta(mista.tipi.size, 'type', 'types') : '');
}
function scelte(prefisso, etichetta, voci, insieme) {
  return el('div.scelte', { role: 'group', 'aria-label': etichetta },
    el('button.scelta', { type: 'button', id: prefisso + '-tutti', 'aria-pressed': String(!insieme.size), testo: 'All', onclick: () => { insieme.clear(); disegna(); } }),
    voci.map(([valore, testo, esteso]) => el('button.scelta', { type: 'button', id: prefisso + '-' + valore, 'aria-label': esteso || testo, 'aria-pressed': String(insieme.has(valore)), testo, onclick: () => { insieme.has(valore) ? insieme.delete(valore) : insieme.add(valore); disegna(); } })));
}
function elencoGruppi(lezione, attuale) {
  // un blocco con un solo esercizio non ha bisogno del suo titolo sopra: basta la riga
  return lezione.blocchi.map(b => el('ul.elenco', {},
    b.gruppi.length > 1 && el('li.occhiello', { testo: b.n + ' ' + b.titolo }),
    b.gruppi.map(g => { const c = contaGruppo(D, g); return el('li', {},
      el('a.voce', { href: '#ex/' + g.id, 'aria-current': g.id === attuale ? 'true' : false },
        el('span.cresce', {}, el('span.voce-titolo', { testo: g.n + ' ' + g.titolo }), el('span.tenue', { testo: TIPI[g.tipo] + (g.parole ? ', with word list' : '') })),
        c.giuste === c.frasi && el('span.ok', {}, icona('fatto')), el('span.mono', { testo: c.giuste + '/' + c.frasi }))); })));
}
const praticaAperta = new Set();
function vistaPratica(codice) {
  const errori = daRivedere(D).length, conti = LEZIONI.map(l => avanzamento(D, l)), chiesta = lezioneDi(codice);
  if (chiesta && !praticaAperta.has(codice)) { praticaAperta.clear(); praticaAperta.add(codice); sezioniAperte.add('pr-' + codice); }
  const viste = lezioniInVista(conti);
  if (chiesta && !viste.includes(chiesta)) viste.unshift(chiesta);
  return [
    errori > 0 && el('section.scheda.interno', {}, bollo('ripasso', 'no'), el('span.cresce', {}, el('b', { testo: 'Mistakes to review ' }), el('span.mono.no', { testo: errori })), info('errori'),
      el('button.btn.principale', { type: 'button', id: 'ripassa', testo: 'Review', onclick: () => apriSessione('review') })),
    conSegno('mescola', sezione('mista', 'Mixed session', riassuntoMista(),
      segmenti('quante', 'Sentences', [[10, '10'], [20, '20'], [30, '30'], [50, '50']], mista.quante, v => { mista.quante = v; disegna(); }),
      sezione('filtro-lezioni', 'Lessons', riassuntoLezioni(), scelte('filtro', 'Lessons', LEZIONI.map(l => [l.id, l.id, nomeLezione(l)]), mista.lezioni)),
      sezione('filtro-tipi', 'Exercise types', riassuntoTipi(), scelte('tipo', 'Exercise types', Object.entries(TIPI), mista.tipi)),
      el('button.btn.principale', { type: 'button', id: 'avvia-mista', testo: 'Start', onclick: () => apriSessione('mixed') }))),
    ...viste.map(l => { const c = conti[LEZIONI.indexOf(l)]; return conStato(segnoDi(c.giuste, c.frasi), pigra('pr-' + l.id, nomeLezione(l), c.giuste + '/' + c.frasi, () => elencoGruppi(l, null))); }),
    altreLezioni(viste)
  ];
}

// ---------- frasi: campi, correzione, esito ----------
const controllate = new Map();   // id della frase -> { esito: 'ok' | 'no' | 'vedi', spazi: [bool], perche: bool }: vale finché l'app è aperta
const posizioni = {};            // elenco di frasi -> a quale frase si è arrivati (telefono)
let sessione = null;             // { tipo: 'review' | 'mixed', ids }
let ultimoCampo = null;          // id dell'ultimo campo usato: lì finisce la parola toccata nella lista
const campoId = (id, spazio) => 'r-' + id + '-' + spazio;
const scritto = (id, spazio) => { const c = document.getElementById(campoId(id, spazio)); return c ? c.value : bozze[campoId(id, spazio)] || ''; };

const quanti = frase => [...frase.chiavi.keys(), ...(frase.versione ? [frase.chiavi.length] : [])];   // i campi di una frase: uno per spazio, più l'altra versione se la chiede

function pulisci(voci) {
  for (const { frase } of voci) {
    controllate.delete(frase.id);
    quanti(frase).forEach(g => { delete bozze[campoId(frase.id, g)]; const c = document.getElementById(campoId(frase.id, g)); if (c) c.value = ''; });
  }
}
function verifica(voce, ripasso) {
  const { frase } = voce, r = correggi(frase, quanti(frase).map(g => scritto(frase.id, g)));
  controllate.set(frase.id, { ...r, scritta: quanti(frase).some(g => scritto(frase.id, g).trim() !== ''), perche: r.esito !== 'ok' });
  if (r.esito !== 'vedi') registra(D, frase.id, r.esito === 'ok', { ripasso });
}
function mostraChiave(voce, ripasso) {
  controllate.set(voce.frase.id, { esito: 'no', spazi: voce.frase.chiavi.map(() => false), perche: true });
  registra(D, voce.frase.id, false, { ripasso });
}
const poi = () => { salva(); disegna(); };

function esitoFrase(voce, stato, opz) {
  const { frase } = voce, id = frase.id;
  const [segno, parola] = { ok: ['giusto', 'Correct'], no: ['sbagliato', 'Not quite'], vedi: ['confronto', 'Compare with the key'] }[stato.esito];
  // si confronta parola per parola la riscrittura, oppure l'altra versione nelle frasi con doppia chiave
  const riscritta = frase.tipo === 'rewrite' && stato.esito !== 'ok', altra = frase.versione && stato.versione !== 'ok';
  const tua = riscritta ? bozze[campoId(id, 0)] : altra ? bozze[campoId(id, frase.chiavi.length)] : '';
  const d = riscritta ? confronta(tua, frase.chiavi[0][0]) : altra && tua ? confronta(tua, frase.chiaviVersione[0]) : null;
  const giudica = giusta => { stato.esito = giusta ? 'ok' : 'no'; registra(D, id, giusta, opz); poi(); };
  return el('div.esito', { role: 'status' },
    el('p.banda.' + stato.esito, {}, icona(segno), el('span.cresce', { testo: parola }),
      stato.esito === 'no' && stato.scritta && el('button.btn.ok', { type: 'button', id: 'ragione-' + id, testo: 'Mark as right', onclick: () => giudica(true) })),   // le chiavi stampate non elencano ogni risposta possibile
    !riscritta && el('p', {}, el('span.occhiello', { testo: 'Key' }), el('span.mono.chiave', { testo: frase.mostra })),
    d && d.tua.length > 0 && el('p.en', {}, el('span.occhiello', { testo: 'Your sentence' }), d.tua.map(x => el(x.ok ? 'span' : 'del', { testo: x.p + ' ' }))),
    d && el('p.en', {}, el('span.occhiello', { testo: riscritta ? 'Key' : 'Other version' }), d.chiave.map(x => el(x.ok ? 'span' : 'ins', { testo: x.p + ' ' }))),
    riscritta && frase.mostra !== frase.chiavi[0][0] && el('p.mono.chiave', { testo: frase.mostra }),
    frase.versione && !d && el('p', {}, el('span.occhiello', { testo: 'Other version' }), el('span.mono.chiave', { testo: frase.versione })),
    stato.esito === 'vedi' && el('div.azioni', {},
      el('button.btn.no', { type: 'button', id: 'torto-' + id, testo: 'I got it wrong', onclick: () => giudica(false) }),
      el('button.btn.ok', { type: 'button', id: 'ragione-' + id, testo: 'I got it right', onclick: () => giudica(true) })),
    stato.perche && frase.perche && el('p.perche.en', { testo: frase.perche }),
    el('div.azioni', {},
      frase.perche && el('button.btn', { type: 'button', id: 'why-' + id, 'aria-expanded': String(!!stato.perche), onclick: () => { stato.perche = !stato.perche; disegna(); } }, icona('perche'), 'Why'),
      el('button.btn', { type: 'button', id: 'rev-' + id, 'aria-pressed': String(segnata(D, id)), onclick: () => { segna(D, id, !segnata(D, id)); poi(); } }, icona('segno'), 'To review')));
}

// bloccoFrase(voce, opz): la frase con i suoi campi; opz = { ripasso, pulsanti (Key e Check accanto alla frase), invio (cosa fa Invio dopo la correzione) }
function bloccoFrase(voce, opz) {
  const { frase } = voce, id = frase.id, stato = controllate.get(id), fatto = !!stato;
  const comuni = g => ({ id: campoId(id, g), 'aria-label': 'Sentence ' + frase.n + ', answer ' + (g + 1), readonly: fatto, autocapitalize: 'none', autocorrect: 'off', autocomplete: 'off', spellcheck: 'false',
    onfocus: e => { ultimoCampo = e.target.id; } });
  const lunga = g => frase.chiavi[g][0].length;
  const invio = e => { if (e.key !== 'Enter') return; e.preventDefault(); if (!fatto) { verifica(voce, opz.ripasso); poi(); } else if (opz.invio) opz.invio(); };
  const campo1 = g => el('input.casella.spazio' + (frase.tipo !== 'gap' || lunga(g) > 16 ? '.lungo' : lunga(g) < 6 && frase.chiavi.length > 2 ? '.corto' : '') + (fatto ? (stato.spazi[g] ? '.ok' : '.no') : ''), { ...comuni(g), enterkeyhint: 'done', onkeydown: invio });
  const altra = frase.chiavi.length;
  return el('article.frase.scheda', { id: 'f-' + id, lang: 'en-GB' },
    el('div.frase-corpo', {},
      el('span.mono.num', { testo: frase.n + '.' }),
      el('div.cresce.pila', {},
        frase.fonte && pezzo('p.en', frase.fonte),
        frase.tipo === 'rewrite' ? el('textarea.casella.area', { ...comuni(0), rows: 3 })
          : el('p.en.spazi', {}, frase.parti ? frase.parti.map(p => typeof p === 'number' ? campo1(p) : p === '\n' ? el('br') : pezzo('span', p)) : campo1(0)),
        frase.versione && el('label.altra', {}, el('span.occhiello', { testo: 'Other version (optional)' }), el('textarea.casella.area', { ...comuni(altra), rows: 2 })),
        fatto && esitoFrase(voce, stato, opz),
        opz.pulsanti && !fatto && el('div.azioni.fine', {},
          el('button.btn', { type: 'button', id: 'key-' + id, testo: 'Key', onclick: () => { mostraChiave(voce, opz.ripasso); poi(); } }),
          el('button.btn.contorno', { type: 'button', id: 'check-' + id, testo: 'Check', onclick: () => { verifica(voce, opz.ripasso); poi(); } })))));
}

// ciò che serve per svolgere un gruppo: istruzioni, testi da leggere (chiusi), lista di parole da toccare
const listeViste = new Set();
function intestazione(gruppo) {
  if (gruppo.parole && !listeViste.has(gruppo.id)) { listeViste.add(gruppo.id); if (insieme()) sezioniAperte.add('parole-' + gruppo.id); }
  if (gruppo.testi.length && !listeViste.has('t' + gruppo.id)) { listeViste.add('t' + gruppo.id); if (insieme() || gruppo.tipo === 'short') gruppo.testi.forEach((x, i) => sezioniAperte.add('testo-' + gruppo.id + '-' + i)); }   // su schermo largo la lista parte aperta, sul telefono chiusa
  return [
    el('p.istruzioni.en', { testo: gruppo.istruzioni + (gruppo.vuoto ? ' Type - where nothing is needed.' : '') }),
    gruppo.parole && conSegno('parole', sezione('parole-' + gruppo.id, 'Word list', conta(gruppo.parole.length, 'word', 'words'),
      el('div.scelte', { role: 'group', 'aria-label': 'Word list' }, gruppo.parole.map((p, i) => el('button.scelta', { type: 'button', id: 'parola-' + gruppo.id + '-' + i, testo: p, onclick: () => {
        const c = (ultimoCampo && document.getElementById(ultimoCampo)) || document.querySelector('#vista input.spazio:not([readonly])');
        if (c && !c.readOnly) { c.value = p; c.focus(); }
      } }))))),
    gruppo.testi.map((t, i) => conSegno('studio', sezione('testo-' + gruppo.id + '-' + i, t.titolo || 'Text to read', '', el('ul.righe.en', {}, t.righe.map(r => el('li', { testo: r }))))))
  ].flat().filter(Boolean);
}

// elencoFrasi(chiave, voci, opz): su schermo largo tutte le frasi insieme, su telefono una alla volta con il riepilogo in fondo
function elencoFrasi(chiave, voci, opz) {
  const fatte = voci.filter(v => controllate.has(v.frase.id)), giuste = fatte.filter(v => controllate.get(v.frase.id).esito === 'ok').length;
  const daCapo = () => { pulisci(voci); posizioni[chiave] = 0; disegna(); scrollTo(0, 0); };
  if (insieme()) {
    let ultimo = null;
    return [
      ...voci.flatMap(v => { const testa = v.gruppo !== ultimo ? intestazione(v.gruppo) : []; ultimo = v.gruppo; return [...testa, bloccoFrase(v, { ...opz, pulsanti: true })]; }),
      el('div.fondo', {},
        el('span.mono.cresce', { testo: fatte.length + ' of ' + voci.length + ' checked, ' + giuste + ' right' }),
        el('button.btn', { type: 'button', id: 'da-capo', testo: 'Clear', onclick: daCapo }),
        el('button.btn', { type: 'button', id: 'tutte-chiavi', testo: 'Show all keys', onclick: () => { voci.filter(v => !controllate.has(v.frase.id)).forEach(v => mostraChiave(v, opz.ripasso)); poi(); } }),
        el('button.btn.principale', { type: 'button', id: 'controlla-tutte', testo: 'Check all', onclick: () => { voci.filter(v => !controllate.has(v.frase.id) && quanti(v.frase).some(g => scritto(v.frase.id, g).trim() !== '')).forEach(v => verifica(v, opz.ripasso)); poi(); } }))];
  }
  const i = posizioni[chiave] || 0;
  if (i >= voci.length) return [
    el('section.scheda.blocco', {}, el('p.risposta', {}, el('span.mono', { testo: giuste + ' / ' + voci.length }), ' right'),
      el('p.tenue', { testo: giuste === voci.length ? 'All correct.' : conta(voci.length - giuste, 'sentence', 'sentences') + ' in Mistakes to review.' })),
    el('div.azioni', {}, el('button.btn', { type: 'button', id: 'da-capo', testo: 'Try again', onclick: daCapo }), el('a.btn.principale', { id: 'fine', href: '#practice', testo: 'Back to Practice' }))];
  const v = voci[i], stato = controllate.get(v.frase.id), ultima = i + 1 >= voci.length;
  const avanti = () => { posizioni[chiave] = i + 1; disegna(); scrollTo(0, 0); const c = document.querySelector('#vista .casella:not([readonly])'); if (c) c.focus(); };
  return [
    el('div.passo', {}, misura(fatte.length, voci.length, 'Sentences checked'), el('span.mono', { testo: (i + 1) + ' / ' + voci.length })),
    ...intestazione(v.gruppo),
    bloccoFrase(v, { ...opz, invio: stato && stato.esito !== 'vedi' ? avanti : null }),
    el('div.fondo', {}, !stato ? [
      el('button.btn', { type: 'button', id: 'mostra-chiave', testo: 'Show key', onclick: () => { mostraChiave(v, opz.ripasso); poi(); } }),
      el('button.btn.principale.cresce', { type: 'button', id: 'controlla', testo: 'Check', onclick: () => { verifica(v, opz.ripasso); poi(); } })]
      : stato.esito !== 'vedi' && el('button.btn.principale.cresce', { type: 'button', id: 'avanti', testo: ultima ? 'Finish' : 'Next sentence', onclick: avanti }))];
}

// ---------- un esercizio: le frasi di un gruppo, nello stesso ordine della scheda ----------
function vistaEsercizio(idGruppo) {
  const trovato = gruppoDi(idGruppo);
  if (!trovato) return [el('section.scheda.blocco', {}, el('p', { testo: 'This exercise is not here any more.' }), el('a.btn', { href: '#practice', testo: 'Back to Practice' }))];
  const voci = trovato.gruppo.frasi.map(f => indiceFrasi().get(f.id));
  const corpo = elencoFrasi('g-' + idGruppo, voci, { ripasso: false });
  return largo() ? [el('div.due', {}, el('aside.scheda.lato', { 'aria-label': 'Exercises of this lesson' }, el('p.etichetta', { testo: nomeLezione(trovato.lezione) }), elencoGruppi(trovato.lezione, idGruppo)), el('div.colonna', {}, corpo))] : corpo;
}

// ---------- una sessione: frasi mescolate oppure errori da rivedere ----------
function apriSessione(tipo) {
  const ids = tipo === 'review' ? daRivedere(D) : estrai(mista.quante, { tipi: [...mista.tipi], lezioni: [...mista.lezioni] });
  if (!ids.length) { avviso('No sentences with these choices'); return; }
  sessione = { tipo, ids };
  pulisci(ids.map(id => indiceFrasi().get(id)));
  posizioni.sessione = 0;
  location.hash = '#session/' + tipo;
}
function vistaSessione(tipo) {
  if (!sessione || sessione.tipo !== tipo) return [el('section.scheda.blocco', {}, el('p', { testo: 'This session is over.' }), el('a.btn', { href: '#practice', testo: 'Back to Practice' }))];
  const corpo = elencoFrasi('sessione', sessione.ids.map(id => indiceFrasi().get(id)), { ripasso: tipo === 'review' });
  return largo() ? [el('div.colonna.sola', {}, corpo)] : corpo;
}
function titoloEsercizio(idGruppo) { const t = gruppoDi(idGruppo); return t ? t.gruppo.n + ' ' + t.gruppo.titolo : 'Exercise'; }
function titoloStudio(chiave) { return lezioneStudio(chiave).titolo; }
