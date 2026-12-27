// SCHERMATE DELL'APP, identità "Linea": Today, Study, Words, Practice. Frasi, esercizi e sessioni stanno in 65-frasi.js.
// Una schermata è una funzione che restituisce gli elementi da mostrare; dopo ogni modifica: salva() e disegna().
// Tutto sta su una linea a fermate: il piano del giorno, le lezioni, le regole, la striscia di una sessione, la decisione che si biforca.

Object.assign(ICONE, {
  giusto: 'M5 12.5l4.5 4.5L19 7.5', sbagliato: 'M6 6l12 12M18 6L6 18', confronto: 'M4 8h16M4 16h10',
  parole: 'M5 4.5h12.5a1.5 1.5 0 0 1 1.5 1.5v13.5H7a2 2 0 0 1-2-2ZM5 17.5a2 2 0 0 1 2-2h12M9 8h6M9 11h4',
  mescola: 'M4 7h3.5l9 10H20M4 17h3.5l2.7-3M13.8 10l2.7-3H20M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5',
  avanti: 'M4 12h16M14 6l6 6l-6 6', apri: 'M9 5l7 7l-7 7', segno: 'M7 4.5h10v15l-5-3.8l-5 3.8Z',
  tema: 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16ZM12 4v16M12 8h6.9M12 12h8M12 16h6.9', dati: 'M5 6.5c0-1.4 3.1-2.5 7-2.5s7 1.1 7 2.5s-3.1 2.5-7 2.5s-7-1.1-7-2.5ZM5 6.5v11c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-11M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5',
  sync: 'M7 18.5a4.3 4.3 0 0 1-.5-8.6a5.7 5.7 0 0 1 11 1.1a3.8 3.8 0 0 1-.3 7.5ZM12 16v-5M9.8 13l2.2-2.2l2.2 2.2'
});

// Il marchio è disegnato una volta sola, nella schermata di avvio (00-pagina.html): da lì si copia nella testata e accanto alle sezioni.
function marchio() {
  return el('span.marchio', { role: 'img', 'aria-label': '{{NOME}}' }, [...document.querySelector('#avvio .marchio').childNodes].map(n => n.cloneNode(true)));
}
document.getElementById('marchio-sezioni').append(...marchio().childNodes);

// da 700 px (tablet, anche in verticale) un esercizio mostra tutto il gruppo di frasi; da 900 px le sezioni stanno a sinistra,
// in Study la prova sta accanto alla regola e in un esercizio c'è l'elenco dei gruppi a lato
const insieme = () => innerWidth >= 700, largo = () => innerWidth >= 900;
let misuraDiPrima = [insieme(), largo()].join();
addEventListener('resize', () => { const ora = [insieme(), largo()].join(); if (ora !== misuraDiPrima) { misuraDiPrima = ora; if (D) disegna(); } });

// bollo('tema'): un'icona su un quadratino tenue, per le testate delle sezioni chiudibili
const bollo = (nome, tono) => el('span.bollo' + (tono ? '.' + tono : ''), {}, icona(nome));
function conSegno(nome, sezione, tono = 'tinta') { sezione.firstChild.prepend(bollo(nome, tono)); return sezione; }

function pezzo(tag, html) { const d = el(tag); d.innerHTML = html; return d; }   // solo per i contenuti di dati/lezioni.js e di PROVE, ripuliti dal generatore e dal controllo
function teoria(html, classi = '') { const d = pezzo('div.teoria' + classi, html); d.lang = 'en-GB'; return d; }
// scegli(...): un menu del sistema, che sul telefono occupa una riga sola anche con molte voci
function scegli(id, etichetta, voci, attuale, alCambio) {
  return el('select.casella', { id, 'aria-label': etichetta, onchange: e => alCambio(e.target.value) }, voci.map(([valore, testo]) => el('option', { value: valore, selected: valore === attuale, testo })));
}
const poi = () => { salva(); disegna(); };

// ---------- i pezzi della linea ----------
// anello('pieno'): la fermata. Vuoto = da fare, mezzo = in corso, pieno = fatto: un segno per significato, senza colore
const anello = stato => el('span.anello' + (stato ? '.' + stato : ''));
const segnoDi = (parte, tutto) => parte >= tutto ? 'pieno' : parte ? 'mezzo' : '';
// tappa(...): una fermata del piano. Si tocca il corpo (un collegamento o un pulsante); senza destinazione è solo una riga di testo
function tappa({ id, href, onclick, colore, ramo, nome, dove, conto, aiuto }) {
  const dentro = [el('span.nome', { testo: nome }), el('span.dove', { testo: dove }), conto && el('span.tempo', { testo: conto })];
  return el('div.fermata.passo' + (ramo ? '.ramo' : '') + (colore ? '.' + colore : ''), {}, anello(),
    href ? el('a.corpo', { id, href }, dentro) : onclick ? el('button.corpo', { type: 'button', id, onclick }, dentro) : el('div.corpo', { id }, dentro), aiuto);
}
// Il ripasso è una diramazione facoltativa: nessuna scadenza, una proposta. Dice quante frasi rivede e quante giuste mescola, non quali.
function passoRipasso(aiuto) {
  const q = quoteDi(D), tutte = daRivedere(D).length;
  if (!q.s) return tappa({ id: 'ripassa', ramo: true, nome: 'Review', dove: 'Nothing to review yet. What you miss waits here, with no deadline.', aiuto });
  return tappa({ id: 'ripassa', ramo: true, colore: 'arancio', nome: 'Review', conto: 'if you like', aiuto, onclick: () => apriSessione('review'),
    dove: (q.s === tutte ? conta(tutte, 'sentence', 'sentences') : q.s + ' of ' + tutte + ' sentences') + ' to review' + (q.g ? ', mixed with ' + q.g + ' you got right' : '') });
}
const capoLezione = lezione => el('div.capo-lezione', {}, el('p.mono', { testo: 'Grammar, lesson ' + numeroLezione(lezione) + ' of ' + LEZIONI.length }), el('h2.grande', { lang: 'en-GB', testo: lezione.titolo }));

// ---------- Today: il piano del giorno sulla linea, un solo pulsante principale, le due linee ----------
// La lezione di oggi è l'ultima aperta o scelta, altrimenti la prima non finita (lezioneDiOggi, 25-motore.js). Toccare una fermata la cambia.
function vistaOggi() {
  const lezione = lezioneDiOggi(D), c = avanzamento(D, lezione), regola = prossimaRegola(D, lezione), nome = regola && nomeRegola(lezione, regola);
  const daLeggere = '#study/' + lezione.id + (regola ? '/' + regola.id : ''), dieci = () => apriSessione('ten', lezione.id);
  return [
    el('div.capo', {}, el('h2.grande', { testo: 'Today' }), el('p.mono', {}, 'Grammar', el('br'), 'lesson ' + numeroLezione(lezione) + ' of ' + LEZIONI.length)),
    el('div.percorso', {},
      tappa({ id: 'passo-leggi', href: daLeggere, colore: 'blu', nome: 'Read', conto: c.lette + ' / ' + c.sezioni,
        dove: regola ? [nome.n, nome.titolo].filter(Boolean).join(' ') : 'Every rule read. Open the lesson again when you like.' }),
      tappa({ id: 'passo-pratica', onclick: dieci, colore: 'verde', nome: 'Practise', conto: c.giuste + ' / ' + c.frasi, dove: '10 sentences on ' + lezione.titolo + ', new ones first' }),
      passoRipasso()),
    regola ? el('a.btn.principale.lunga', { id: 'continua', href: daLeggere }, el('span', { testo: 'Continue: read ' + (nome.n || nome.titolo) }), icona('avanti'))
      : el('button.btn.principale.lunga', { type: 'button', id: 'continua', onclick: dieci }, el('span', { testo: 'Practise 10 sentences' }), icona('avanti')),
    el('section.linee', { 'aria-label': 'Lines' },
      el('div.una-linea', {},
        el('div.linea-testa', {}, el('h2', { testo: 'Grammar' }), info('oggi'), el('span.mono', { testo: LEZIONI.length + ' lessons' })),
        el('div.tratta', { role: 'group', 'aria-label': 'Grammar lessons' }, LEZIONI.map(l => {
          const a = avanzamento(D, l), stato = a.stato === 'Completed' ? '.pieno' : a.stato === 'In progress' ? '.mezzo' : '';
          return el('button.stop' + stato + (l === lezione ? '.qui' : ''), { type: 'button', id: 'fermata-' + l.id, 'aria-pressed': String(l === lezione), 'aria-label': nomeLezione(l),
            onclick: () => { D.imp.lezione = l.id; poi(); } }, el('span.num', { testo: numeroLezione(l) }));
        })),
        el('div.didascalia', { id: 'lezione-di-oggi' }, el('b', { testo: numeroLezione(lezione) }),
          el('div', {}, el('strong', { lang: 'en-GB', testo: lezione.titolo }), el('span.tenue', { testo: c.lette + ' / ' + c.sezioni + ' rules read, ' + c.giuste + ' / ' + c.frasi + ' sentences right' }))),
        // i tempi verbali, tutti insieme: una vista di consultazione della parte Grammar, la stessa che apre l'icona nella testata
        el('a.alla-regola', { id: 'apri-tempi', href: '#tenses' }, icona('tempi'), el('span.cresce', {}, 'Tenses timeline', el('span.tenue', { testo: 'All twelve tenses, active and passive' })), icona('apri'))),
      el('div.una-linea', {},
        el('div.linea-testa', {}, el('h2', { testo: 'Exam' }), el('span.mono', { testo: 'IELTS' })),
        el('div.tratteggio', { 'aria-hidden': 'true' }),
        el('p.tenue', { testo: 'The second line. Its stops arrive with the exam material.' })))
  ];
}

// ---------- Study: la sintesi in testa, le regole come fermate, la prova accanto ----------
// sintesiDi(lezione) -> { resto, righe }: la parte "overview" della lezione. Dove le sue righe rimandano alle sezioni (a.ref, oggi in A16 e A17)
// ogni riga diventa la forma ricca della sua regola (domanda, nome, formula, esempi) ed esce dalla sintesi; il resto (introduzione, schema,
// punti chiave) resta in testa. Dove i rimandi non ci sono la sintesi resta intera e le regole hanno la forma sobria.
const sintesi = new Map();
function sintesiDi(lezione) {
  if (!sintesi.has(lezione.id)) {
    const d = pezzo('div', (lezione.parti.find(p => p.html) || { html: '' }).html), righe = new Map();
    for (const ul of d.querySelectorAll('ul.ov')) {
      const voci = [...ul.children];
      if (!voci.length || !voci.every(li => li.querySelector('a.ref'))) continue;
      for (const li of voci) {
        const ref = li.querySelector('a.ref'), id = ref.getAttribute('href').split('/').pop(), dentro = s => (li.querySelector(s) || { innerHTML: '', textContent: '' });
        ref.remove();
        righe.set(id, { domanda: dentro('.k').innerHTML, nome: dentro('.fm').textContent.trim(), formula: dentro('.j > .f').innerHTML, esempi: [...li.querySelectorAll('.eg')].map(e => e.innerHTML) });
      }
      if (ul.previousElementSibling && ul.previousElementSibling.tagName === 'H4') ul.previousElementSibling.remove();
      ul.remove();
    }
    sintesi.set(lezione.id, { resto: d.innerHTML, righe });
  }
  return sintesi.get(lezione.id);
}
// il nome di una regola come lo mostra la linea: quello della sintesi dove c'è, altrimenti il titolo della sezione (o del suo gruppo)
function nomeRegola(lezione, sezione) {
  const riga = sintesiDi(lezione).righe.get(sezione.id), nome = nomeSezione(lezione, sezione);
  return riga && riga.nome ? { n: nome.n, titolo: riga.nome } : nome;
}
const etichettaRegola = (lezione, sezione) => { const nome = nomeRegola(lezione, sezione); return [nome.n, nome.titolo].filter(Boolean).join(' '); };

const pieneAperte = new Set();     // le regole aperte per intero: restano aperte finché l'app è aperta
const sintesiChiuse = new Set();   // le lezioni di cui si è chiusa la sintesi
const decisi = {};                 // id della lezione -> le risposte date in Decide
let prova = null;                  // la prova aperta: { lezione, sezione }
const lezioneStudio = chiave => lezioneDi((chiave || '').split('/')[0]) || lezioneDiOggi(D);
// arrivando su una regola (da Today, da un rimando del feedback, da un rimando interno della teoria) la si trova aperta per intero
function arrivoStudio(chiave) { const meta = (chiave || '').split('/')[1]; if (meta) pieneAperte.add(meta); }

function apriProva(lezione, idSezione) {
  prova = { lezione: lezione.id, sezione: idSezione };
  pulisci(frasiDiProva(lezione.id, idSezione).map(x => x.voce));
  disegna();
  const dove = document.getElementById(largo() ? idSezione : 'prova');
  if (dove) dove.scrollIntoView({ block: largo() ? 'start' : 'nearest' });
}
// Try: le frasi semplici di una regola. Completarle (anche chiedendo la chiave) segna la regola come letta.
function pannelloProva(lezione) {
  const s = prova && prova.lezione === lezione.id && sezioniDi(lezione).find(x => x.id === prova.sezione), frasi = s ? frasiDiProva(lezione.id, s.id) : [];
  if (!frasi.length) return el('div.cornice', { id: 'prova' }, el('span.mono', { testo: 'Try now' }), el('p.tenue', { testo: 'Choose Try on a rule: its sentences open here, next to the rule.' }));
  const fatte = frasi.filter(x => controllate.has(x.voce.frase.id)), tutte = sezioniDi(lezione);
  const dopo = tutte.slice(tutte.indexOf(s) + 1).find(x => frasiDiProva(lezione.id, x.id).length);
  const completa = () => { if (frasi.every(x => controllate.has(x.voce.frase.id)) && !letta(D, s.id)) leggi(D, s.id, true); };
  return el('section.cornice.prova', { id: 'prova', 'aria-label': 'Try now' },
    el('span.mono', { testo: 'Try now: ' + etichettaRegola(lezione, s) }),
    frasi.map(x => bloccoFrase(x.voce, { prova: true, pulsanti: true, ripasso: false, dopo: completa })),
    fatte.length === frasi.length && el('div.azioni', {},
      dopo && el('button.btn.piccolo', { type: 'button', id: 'prova-dopo', testo: 'Next rule' + (nomeRegola(lezione, dopo).n ? ': ' + nomeRegola(lezione, dopo).n : ''), onclick: () => apriProva(lezione, dopo.id) }),
      el('button.testo-btn', { type: 'button', id: 'chiudi-prova', testo: 'Close', onclick: () => { prova = null; disegna(); } })));
}

// Decide: l'albero della lezione come domande da toccare, una sotto l'altra; la linea arriva all'esito e al suo esempio.
// Generico: lo guidano i dati (PROVE[lezione].albero). Una lezione senza albero non ha questa parte.
function decide(lezione) {
  const albero = proveDi(lezione.id).albero;
  if (!albero) return null;
  const risposte = decisi[lezione.id] || [], { passi, domanda, esito } = percorri(albero, risposte);
  const tasti = (i, scelta) => el('div.azioni', {}, [['yes', 'Yes'], ['no', 'No']].map(([v, testo]) =>
    el('button.scelta', { type: 'button', id: 'decide-' + i + '-' + v, 'aria-pressed': String(scelta === v), testo, onclick: () => { decisi[lezione.id] = [...risposte.slice(0, i), v]; disegna(); } })));
  return el('section.decidi', { id: 'decide', 'aria-label': 'Decide' },
    el('div.linea-testa', {}, el('h2.titolo', { testo: albero.titolo }),
      risposte.length > 0 && el('button.testo-btn', { type: 'button', id: 'decide-da-capo', testo: 'Start again', onclick: () => { delete decisi[lezione.id]; disegna(); } })),
    el('div.percorso.decide', {},
      passi.map((p, i) => el('div.fermata.domanda.fatta', {}, anello('pieno'), el('div.corpo', {}, el('span.q', { testo: p.testo }), tasti(i, p.risposta)))),
      domanda && el('div.fermata.domanda', {}, anello(), el('div.corpo', {}, el('span.q', { testo: domanda.testo }), tasti(passi.length, null))),
      esito && el('div.fermata.raggiunto', {}, el('span.capolinea'), el('div.corpo', {}, el('span.esito', { lang: 'en-GB', testo: esito.esito }), el('span', { testo: esito.nota })))),
    el('div.cornice', { id: 'decide-esito', 'aria-live': 'polite' }, esito ? [el('span.mono', { testo: 'Example for ' + esito.esito }), pezzo('p.en', esito.esempio)]
      : el('p.tenue', { testo: albero.guida || 'Answer the questions: the line shows the way.' })));
}

// Una regola è una fermata: l'anello dice se è letta (si tocca per segnarla a mano); sulla stessa riga numero e titolo a sinistra e i due comandi
// piccoli a destra ("Try" dove ci sono frasi semplici, e la regola completa); sotto, la forma ricca o la prima frase. Chiusa, una regola è una riga.
// I comandi mostrano poche lettere ("Try 2", "Rule"): il resto del nome è scritto per chi ascolta (.sv), così il nome intero resta "Try 2 sentences", "Full rule".
function fermataRegola(lezione, s, parole) {
  const riga = sintesiDi(lezione).righe.get(s.id), nome = nomeRegola(lezione, s), frasi = frasiDiProva(lezione.id, s.id);
  const provate = frasi.filter(x => D.esiti[x.voce.frase.id]).length, aperta = pieneAperte.has(s.id), inProva = !!prova && prova.sezione === s.id;
  const primo = !riga && !aperta && /^\s*<p>([\s\S]*?)<\/p>/.exec(s.html), anteprima = primo && primo[1].replace(/<[^>]+>/g, '').length <= 220 ? primo[1] : '';
  const sv = testo => el('span.sv', { testo });
  return el('article.fermata.regola', { id: s.id },
    el('button.tocco', { type: 'button', id: 'letta-' + s.id, 'aria-pressed': String(letta(D, s.id)), 'aria-label': 'Read: ' + [nome.n, nome.titolo].filter(Boolean).join(' '),
      onclick: () => { leggi(D, s.id, !letta(D, s.id)); poi(); } }, anello(letta(D, s.id) ? 'pieno' : provate ? 'mezzo' : '')),
    el('div.corpo', { lang: 'en-GB' },
      el('div.regola-testa', {},
        el('h3', {}, nome.n && el('span.mono', { testo: nome.n }), nome.titolo),
        el('div.comandi', {},
          frasi.length > 0 && el('button.comando.pieno', { type: 'button', id: 'try-' + s.id, 'aria-expanded': String(inProva),
            onclick: () => { if (inProva && !largo()) { prova = null; disegna(); } else apriProva(lezione, s.id); } }, el('span', {}, 'Try ' + frasi.length, sv(frasi.length === 1 ? ' sentence' : ' sentences'))),
          el('button.comando', { type: 'button', id: 'piena-' + s.id, 'aria-expanded': String(aperta), onclick: () => { aperta ? pieneAperte.delete(s.id) : pieneAperte.add(s.id); disegna(); } },
            el('span', {}, !parole && sv(aperta ? 'Close the full ' : 'Full '), el('span.dicitura', { testo: parole ? (aperta ? 'Hide' : 'Show') : 'rule' }), icona('freccia'))))),
      riga && riga.domanda && pezzo('p.domanda-k', riga.domanda),
      riga && riga.formula && pezzo('p.f', riga.formula),
      riga ? riga.esempi.map(e => pezzo('span.en', e)) : anteprima && pezzo('p.en.anteprima', anteprima),
      inProva && !largo() && pannelloProva(lezione),
      aperta && teoria(s.html, '.piena')));
}
function vistaStudio(chiave) {
  const lezione = lezioneStudio(chiave), resto = sintesiDi(lezione).resto, chiusa = sintesiChiuse.has(lezione.id);
  if (lezioneDi((chiave || '').split('/')[0]) && D.imp.lezione !== lezione.id) { D.imp.lezione = lezione.id; salva(); }   // la prossima volta si riparte da qui
  if (prova && prova.lezione !== lezione.id) prova = null;
  const parti = lezione.parti.filter(p => p.gruppi.length);
  return [
    capoLezione(lezione),
    el('div.scelta-lezione', {}, scegli('scelta-lezione', 'Lesson', LEZIONI.map(l => [l.id, nomeLezione(l)]), lezione.id, v => { location.hash = '#study/' + v; }),
      el('a.btn', { id: 'apri-parole', href: '#words' }, icona('parole'), 'Words')),
    el('p.legenda', { lang: 'en-GB', 'aria-label': 'Colours' }, lezione.colori.map(([parola, classe]) => el('span', {}, el('span.' + classe, { testo: parola })))),
    resto && el('section.sintesi', { id: 'sintesi' },
      el('div.linea-testa', {}, el('h2', { testo: 'In short' }), info('regole'),
        el('button.testo-btn', { type: 'button', id: 'apri-sintesi', 'aria-expanded': String(!chiusa), testo: chiusa ? 'Show' : 'Hide', onclick: () => { chiusa ? sintesiChiuse.delete(lezione.id) : sintesiChiuse.add(lezione.id); disegna(); } })),
      !chiusa && teoria(resto)),
    el('div.due', {},
      el('div.colonna', {},
        decide(lezione),
        parti.flatMap((p, i) => [(parti.length > 1 || i > 0) && el('h2.parte', { testo: p.titolo }),
          ...p.gruppi.map(g => el('section.gruppo', { id: 'st-' + lezione.id + '-' + g.id }, el('h2', { lang: 'en-GB', testo: g.titolo }), g.intro && teoria(g.intro, '.intro'),
            el('div.percorso', {}, g.sezioni.map(s => fermataRegola(lezione, s, p.id === 'words')))))]),
        el('button.btn.principale.lunga', { type: 'button', id: 'pratica-lezione', onclick: () => apriSessione('ten', lezione.id) }, el('span', { testo: 'Practise 10 sentences' }), icona('avanti'))),
      largo() && el('aside.lato', { 'aria-label': 'Try now' }, pannelloProva(lezione)))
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
    elenco.replaceChildren(trovate.length ? el('section.blocco', {}, el('p.mono', { testo: conta(trovate.length, 'entry', 'entries') + (parole.quali === 'verbs' ? ': base form, past simple, past participle' : '') }), el('ul.elenco', {}, trovate.map(rigaParola)))
      : el('section.cornice', {}, el('p', { testo: 'Nothing found. Try another word or choose all lessons.' })));
  };
  const cambia = (k, v) => { parole[k] = v; disegna(); };
  riempi();
  return [
    el('div.capo-lezione', {}, el('p.mono', { testo: 'Words, sounds, irregular verbs' }), el('h2.grande', { testo: 'Words' })),
    el('div.riga.varieta-riga', {}, el('span.etichetta', { id: 'varieta-parole', testo: 'British English' }), info('britannico'), el('span.cresce')),
    segmenti('parole', 'List', [['words', 'Words and sounds'], ['verbs', 'Irregular verbs']], parole.quali, v => cambia('quali', v)),
    el('div.scelta-lezione', {},
      el('input.casella', { type: 'search', id: 'cerca', 'aria-label': 'Search', placeholder: 'Search', value: parole.testo, autocomplete: 'off', autocapitalize: 'none', oninput: e => { parole.testo = e.target.value; riempi(); } }),
      scegli('lezione-parole', 'Lesson', [['', 'All lessons'], ...LEZIONI.map(l => [l.id, nomeLezione(l)])], parole.lezione, v => cambia('lezione', v))),
    elenco];
}

// ---------- Practice: dieci frasi, il ripasso, gli esercizi interi della lezione, la sessione mista ----------
// nessuna scelta = tutto: si tocca solo ciò che si vuole
const mista = { quante: 20, tipi: new Set(), lezioni: new Set() };
const riassuntoTipi = () => mista.tipi.size ? [...mista.tipi].map(t => TIPI[t]).join(', ') : 'All';
const riassuntoLezioni = () => mista.lezioni.size ? LEZIONI.filter(l => mista.lezioni.has(l.id)).map(numeroLezione).join(', ') : 'All';
function riassuntoMista() {
  return mista.quante + ' sentences' + (mista.lezioni.size ? ', ' + conta(mista.lezioni.size, 'lesson', 'lessons') : '') + (mista.tipi.size ? ', ' + conta(mista.tipi.size, 'type', 'types') : '');
}
function scelte(prefisso, etichetta, voci, insieme) {
  return el('div.scelte', { role: 'group', 'aria-label': etichetta },
    el('button.scelta', { type: 'button', id: prefisso + '-tutti', 'aria-pressed': String(!insieme.size), testo: 'All', onclick: () => { insieme.clear(); disegna(); } }),
    voci.map(([valore, testo, esteso]) => el('button.scelta', { type: 'button', id: prefisso + '-' + valore, 'aria-label': esteso || testo, 'aria-pressed': String(insieme.has(valore)), testo, onclick: () => { insieme.has(valore) ? insieme.delete(valore) : insieme.add(valore); disegna(); } })));
}
// gli esercizi di una lezione, con gli stessi gruppi della scheda: un blocco con un solo esercizio non ha bisogno del suo titolo sopra
function elencoGruppi(lezione, attuale) {
  return lezione.blocchi.map(b => el('ul.elenco.voci', {},
    b.gruppi.length > 1 && el('li.occhiello', { lang: 'en-GB', testo: b.n + ' ' + b.titolo }),
    b.gruppi.map(g => { const c = contaGruppo(D, g); return el('li', {},
      el('a.voce', { href: '#ex/' + g.id, 'aria-current': g.id === attuale ? 'true' : false }, anello(segnoDi(c.giuste, c.frasi) || (c.fatte ? 'mezzo' : '')),
        el('span.nome', {}, el('span.voce-titolo', { lang: 'en-GB', testo: g.n + ' ' + g.titolo }), el('span.mono', { testo: TIPI[g.tipo] + ', ' + conta(g.frasi.length, 'sentence', 'sentences') + (g.parole ? ', word list' : '') })),
        el('span.conto', { testo: c.giuste + ' / ' + c.frasi }))); })));
}
function vistaPratica(codice) {
  const lezione = lezioneDi(codice) || lezioneDiOggi(D), c = avanzamento(D, lezione);
  if (lezioneDi(codice) && D.imp.lezione !== lezione.id) { D.imp.lezione = lezione.id; salva(); }
  return [
    capoLezione(lezione),
    el('div.scelta-lezione', {}, scegli('scelta-lezione', 'Lesson', LEZIONI.map(l => [l.id, nomeLezione(l)]), lezione.id, v => { location.hash = '#practice/' + v; })),
    el('div.percorso', {},
      tappa({ id: 'dieci', onclick: () => apriSessione('ten', lezione.id), colore: 'verde', nome: '10 sentences', dove: 'From the whole lesson, new ones first', conto: c.giuste + ' / ' + c.frasi }),
      passoRipasso(info('errori'))),
    el('section.gruppo', { id: 'pr-' + lezione.id }, el('div.linea-testa', {}, el('h2', { testo: 'Exercises, in full' }), info('correzione')), elencoGruppi(lezione, null)),
    conSegno('mescola', sezione('mista', 'Mixed session', riassuntoMista(),
      el('div.riga', {}, el('span.etichetta', { testo: 'Sentences' }), info('mista'), el('span.cresce')),
      segmenti('quante', 'Sentences', [[10, '10'], [20, '20'], [30, '30'], [50, '50']], mista.quante, v => { mista.quante = v; disegna(); }),
      sezione('filtro-lezioni', 'Lessons', riassuntoLezioni(), scelte('filtro', 'Lessons', LEZIONI.map(l => [l.id, String(numeroLezione(l)), nomeLezione(l)]), mista.lezioni)),
      sezione('filtro-tipi', 'Exercise types', riassuntoTipi(), scelte('tipo', 'Exercise types', Object.entries(TIPI), mista.tipi)),
      el('button.btn.principale', { type: 'button', id: 'avvia-mista', testo: 'Start', onclick: () => apriSessione('mixed') })))
  ];
}
