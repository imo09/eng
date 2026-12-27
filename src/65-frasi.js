// FRASI, ESERCIZI, SESSIONI: i campi di una frase, la correzione (25-motore.js), l'esito con l'indizio, il perché e il rimando alla regola.
// Sessioni (dieci frasi, ripasso, mista): sempre una frase alla volta, con la striscia e la schermata di fine.
// Esercizi interi: una frase alla volta sul telefono, tutto il gruppo da 700 px, con l'elenco dei gruppi a lato da 900 px.

const controllate = new Map();   // id della frase -> { esito: 'ok' | 'no' | 'vedi', spazi: [bool], scritta }: vale finché l'app è aperta
const posizioni = {};            // elenco di frasi -> a quale frase si è arrivati (una alla volta)
let sessione = null;             // { tipo: 'ten' | 'review' | 'mixed', ids, lezione }
let ultimoCampo = null;          // id dell'ultimo campo usato: lì finiscono il tasto premuto e la parola toccata nella lista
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
  controllate.set(frase.id, { ...r, scritta: quanti(frase).some(g => scritto(frase.id, g).trim() !== '') });
  if (r.esito !== 'vedi') registra(D, frase.id, r.esito === 'ok', { ripasso });
}
function mostraChiave(voce, ripasso) {
  controllate.set(voce.frase.id, { esito: 'no', spazi: voce.frase.chiavi.map(() => false) });
  registra(D, voce.frase.id, false, { ripasso });
}

// segnaIndizio(nodo, 'new hospital'): evidenzia l'indizio dentro il testo di un elemento, anche quando attraversa una parola toccabile
function segnaIndizio(nodo, indizio) {
  const giro = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT), nodi = [];
  let testo = '';
  for (let n; (n = giro.nextNode());) { nodi.push({ n, da: testo.length }); testo += n.textContent; }
  const inizio = testo.indexOf(indizio);
  if (inizio < 0) return false;
  for (const { n, da } of nodi) {
    const a = Math.max(inizio, da) - da, b = Math.min(inizio + indizio.length, da + n.textContent.length) - da;
    if (b <= a) continue;
    const parte = n.splitText(a);
    parte.splitText(b - a);
    const segno = el('span.indizio');
    parte.replaceWith(segno);
    segno.append(parte);
  }
  return true;
}
// il percorso nell'albero di Decide, solo per le frasi che lo hanno: le domande con la loro risposta, poi l'esito
function viaDi(ag) {
  const albero = proveDi(ag.lezione.id).albero, p = ag.via && albero ? percorri(albero, ag.via) : null;
  if (!p || !p.esito) return null;
  const parola = r => r === 'yes' ? 'Yes' : 'No';
  return el('div.percorso.via', { role: 'img', 'aria-label': p.passi.map(x => x.testo + ' ' + parola(x.risposta)).join('. ') + '. So: ' + p.esito.esito },
    p.passi.map(x => el('div.fermata', {}, anello(), el('div.corpo', {}, el('span', { testo: x.testo }), el('strong', { testo: parola(x.risposta) })))),
    el('div.fermata', {}, el('span.capolinea'), el('div.corpo', {}, el('span.esito', { testo: p.esito.esito }))));
}

// L'esito di una frase: il verdetto, la chiave, il confronto per le riscritture, il perché, il percorso e il rimando alla regola.
function esitoFrase(voce, stato, opz) {
  const { frase } = voce, id = frase.id, ag = aggancio(id);
  const parola = { ok: 'Right', no: 'Not quite', vedi: 'Compare with the key' }[stato.esito];
  // si confronta parola per parola la riscrittura, oppure l'altra versione nelle frasi con doppia chiave
  const riscritta = frase.tipo === 'rewrite' && stato.esito !== 'ok', altra = frase.versione && stato.versione !== 'ok';
  const tua = riscritta ? bozze[campoId(id, 0)] : altra ? bozze[campoId(id, frase.chiavi.length)] : '';
  const d = riscritta ? confronta(tua, frase.chiavi[0][0]) : altra && tua ? confronta(tua, frase.chiaviVersione[0]) : null;
  const giudica = giusta => { stato.esito = giusta ? 'ok' : 'no'; registra(D, id, giusta, opz); if (opz.dopo) opz.dopo(); poi(); };
  return el('div.esito', { role: 'status' },
    el('div.verdetto.' + stato.esito, {}, el('strong', { testo: parola }),
      stato.esito === 'no' && stato.scritta && el('button.testo-btn', { type: 'button', id: 'ragione-' + id, testo: 'Mark as right', onclick: () => giudica(true) })),   // le chiavi stampate non elencano ogni risposta possibile
    !riscritta && el('p.riga-chiave', {}, el('span.occhiello', { testo: 'Key' }), el('span.chiave', { testo: frase.mostra })),
    d && d.tua.length > 0 && el('p.en', {}, el('span.occhiello', { testo: 'Your sentence' }), d.tua.map(x => el(x.ok ? 'span' : 'del', { testo: x.p + ' ' }))),
    d && el('p.en', {}, el('span.occhiello', { testo: riscritta ? 'Key' : 'Other version' }), d.chiave.map(x => el(x.ok ? 'span' : 'ins', { testo: x.p + ' ' }))),
    riscritta && frase.mostra !== frase.chiavi[0][0] && el('p.chiave', { testo: frase.mostra }),
    frase.versione && !d && el('p.riga-chiave', {}, el('span.occhiello', { testo: 'Other version' }), el('span.chiave', { testo: frase.versione })),
    stato.esito === 'vedi' && el('div.azioni', {},
      el('button.btn.no', { type: 'button', id: 'torto-' + id, testo: 'I got it wrong', onclick: () => giudica(false) }),
      el('button.btn.ok', { type: 'button', id: 'ragione-' + id, testo: 'I got it right', onclick: () => giudica(true) })),
    frase.perche && el('p.perche.en', { id: 'why-' + id }, el('span.occhiello', { testo: 'Why' }), frase.perche),
    ag && viaDi(ag),
    ag && !opz.prova && el('a.alla-regola', { id: 'regola-' + id, href: '#study/' + ag.lezione.id + '/' + ag.sezione.id, 'aria-label': 'Go to the rule: ' + etichettaRegola(ag.lezione, ag.sezione) },
      nomeRegola(ag.lezione, ag.sezione).n && el('span.mono', { testo: nomeRegola(ag.lezione, ag.sezione).n }), el('span.cresce', { testo: nomeRegola(ag.lezione, ag.sezione).titolo }), icona('apri')),
    el('div.azioni', {},
      el('button.btn.piccolo', { type: 'button', id: 'rev-' + id, 'aria-pressed': String(segnata(D, id)), onclick: () => { segna(D, id, !segnata(D, id)); poi(); } }, icona('segno'), 'To review')));
}

// un tasto delle risposte finisce nel campo attivo (l'ultimo toccato), altrimenti nel primo vuoto; poi il campo attivo è il prossimo vuoto
function premi(frase, testo) {
  const campi = quanti(frase).map(g => document.getElementById(campoId(frase.id, g))).filter(Boolean);
  const campo = campi.find(c => c.id === ultimoCampo) || campi.find(c => !c.value) || campi[0];
  if (!campo || campo.readOnly) return;
  campo.value = testo;
  bozze[campo.id] = testo;
  const dopo = campi.find(c => !c.value) || campo;
  ultimoCampo = dopo.id;
  for (const c of document.querySelectorAll('.spazio.attivo')) c.classList.remove('attivo');
  if (campi.length > 1) dopo.classList.add('attivo');
}

// bloccoFrase(voce, opz): la frase con i suoi campi, poi con il suo esito.
// opz = { ripasso, pulsanti (Key e Check accanto alla frase), numero (il numero della frase nell'esercizio), invio (cosa fa Invio dopo la correzione),
//         prova (dentro Try: niente rimando, la regola è lì accanto), dopo (da fare dopo ogni correzione) }
function bloccoFrase(voce, opz) {
  const { frase } = voce, id = frase.id, stato = controllate.get(id), fatto = !!stato, tasti = !fatto && tastiPer(frase), ag = fatto && aggancio(id);
  const controlla = () => { verifica(voce, opz.ripasso); if (opz.dopo) opz.dopo(); poi(); };
  const comuni = g => ({ id: campoId(id, g), 'aria-label': 'Sentence ' + frase.n + ', answer ' + (g + 1), readonly: fatto, autocapitalize: 'none', autocorrect: 'off', autocomplete: 'off', spellcheck: 'false',
    onfocus: e => { ultimoCampo = e.target.id; for (const c of document.querySelectorAll('.spazio.attivo')) c.classList.remove('attivo'); } });
  const lunga = g => frase.chiavi[g][0].length;
  const invio = e => { if (e.key !== 'Enter') return; e.preventDefault(); if (!fatto) controlla(); else if (opz.invio) opz.invio(); };
  const campo1 = g => el('input.casella.spazio' + (frase.tipo !== 'gap' || lunga(g) > 16 ? '.lungo' : lunga(g) < 6 && (frase.chiavi.length > 2 || tastiPer(frase)) ? '.corto' : '') + (fatto ? (stato.spazi[g] ? '.ok' : '.no') : ''), { ...comuni(g), enterkeyhint: 'done', onkeydown: invio });
  const altra = frase.chiavi.length;
  const testo = el('div.cresce.pila', {},
    frase.fonte && pezzo('p.en.fonte' + (tasti && frase.tipo === 'short' ? '.scelte' : ''), frase.fonte),
    frase.tipo === 'rewrite' ? el('textarea.casella.area', { ...comuni(0), rows: 3 })
      : el('p.en.spazi', {}, frase.parti ? frase.parti.map(p => typeof p === 'number' ? campo1(p) : p === '\n' ? el('br') : pezzo('span', p)) : campo1(0)),
    frase.versione && el('label.altra', {}, el('span.occhiello', { testo: 'Other version (optional)' }), el('textarea.casella.area', { ...comuni(altra), rows: 2 })),
    tasti && el('div.tasti', { role: 'group', 'aria-label': 'Answers' }, tasti.map((t, k) => el('button.tasto', { type: 'button', id: 'tasto-' + id + '-' + k, testo: t, onclick: () => premi(frase, t) }))),
    opz.prova && !tasti && !fatto && voce.gruppo.vuoto && el('p.tenue', { testo: 'Type - where nothing is needed.' }),
    fatto && esitoFrase(voce, stato, opz),
    opz.pulsanti && !fatto && el('div.azioni.fine', {},
      el('button.btn.piccolo', { type: 'button', id: 'key-' + id, testo: 'Key', onclick: () => { mostraChiave(voce, opz.ripasso); if (opz.dopo) opz.dopo(); poi(); } }),
      el('button.btn.piccolo.contorno', { type: 'button', id: 'check-' + id, testo: 'Check', onclick: controlla })));
  // l'indizio che porta alla risposta si segna nella frase solo dopo la correzione: nel primo pezzo di testo che lo contiene
  if (ag && ag.indizio) [...testo.querySelectorAll('.fonte, .spazi > span')].some(n => segnaIndizio(n, ag.indizio));
  return el('article.frase', { id: 'f-' + id, lang: 'en-GB' }, el('div.frase-corpo', {}, opz.numero && el('span.mono.num', { testo: frase.n + '.' }), testo));
}

// ciò che serve per svolgere un gruppo: istruzioni, testi d'appoggio (chiudibili), lista di parole da toccare
const listeViste = new Set();
function intestazione(gruppo) {
  if (gruppo.parole && !listeViste.has(gruppo.id)) { listeViste.add(gruppo.id); if (insieme()) sezioniAperte.add('parole-' + gruppo.id); }
  if (gruppo.testi.length && !listeViste.has('t' + gruppo.id)) { listeViste.add('t' + gruppo.id); if (insieme() || gruppo.tipo === 'short') gruppo.testi.forEach((x, i) => sezioniAperte.add('testo-' + gruppo.id + '-' + i)); }   // su schermo largo la lista parte aperta, sul telefono chiusa
  return [
    el('p.istruzioni', { lang: 'en-GB', testo: gruppo.istruzioni + (gruppo.vuoto ? ' Type - where nothing is needed.' : '') }),
    gruppo.parole && conSegno('parole', sezione('parole-' + gruppo.id, 'Word list', conta(gruppo.parole.length, 'word', 'words'),
      el('div.scelte', { role: 'group', 'aria-label': 'Word list' }, gruppo.parole.map((p, i) => el('button.scelta', { type: 'button', id: 'parola-' + gruppo.id + '-' + i, testo: p, onclick: () => {
        const c = (ultimoCampo && document.getElementById(ultimoCampo)) || document.querySelector('#vista input.spazio:not([readonly])');
        if (c && !c.readOnly) { c.value = p; c.focus(); }
      } }))))),
    gruppo.testi.map((t, i) => conSegno('parole', sezione('testo-' + gruppo.id + '-' + i, t.titolo || 'Text to read', '', el('ul.righe.en', { lang: 'en-GB' }, t.righe.map(r => el('li', { testo: r }))))))
  ].flat().filter(Boolean);
}

// la striscia di una sessione: una fermata per frase (piena se giusta, con l'anello arancio se no), oppure una barra quando le frasi sono molte
function lineaSessione(voci, i, finita) {
  const etichetta = 'Sentence ' + Math.min(i + 1, voci.length) + ' of ' + voci.length;
  if (voci.length > 12) {
    const barra = el('div.barra-linea', { role: 'img', 'aria-label': etichetta }, el('i'));
    barra.firstChild.style.width = Math.round(100 * (finita ? voci.length : i) / voci.length) + '%';
    return barra;
  }
  return el('div.striscia-linea', { role: 'img', 'aria-label': etichetta }, voci.map((v, k) => {
    const c = controllate.get(v.frase.id);
    return el('span' + (c ? '.fatta.' + (c.esito === 'ok' ? 'giusta' : c.esito === 'no' ? 'errata' : 'vista') : '') + (!finita && k === i ? '.ora' : ''));
  }));
}
// la schermata di fine: quante giuste, dove aspettano le altre, un solo pulsante principale
function fineFrasi(chiave, voci, opz, daCapo) {
  const giuste = voci.filter(v => controllate.has(v.frase.id) && controllate.get(v.frase.id).esito === 'ok').length, perse = voci.length - giuste, q = quoteDi(D);
  return [
    lineaSessione(voci, voci.length, true),
    el('p.grande.finale', { id: 'finale', testo: giuste + ' of ' + voci.length + ' right' }),
    el('p.en', { testo: perse ? 'The ' + conta(perse, 'sentence', 'sentences') + ' you missed ' + (perse === 1 ? 'waits' : 'wait') + ' in Review. No deadline: open it when you like.' : 'Nothing missed here.' }),
    opz.sessione ? el('a.btn.principale.lunga', { id: 'fine', href: '#' }, el('span', { testo: 'Back to Today' }), icona('avanti'))
      : el('a.btn.principale.lunga', { id: 'fine', href: '#practice/' + voci[0].lezione.id }, el('span', { testo: 'Back to Practice' }), icona('avanti')),
    el('div.azioni', {},
      !opz.sessione && el('button.btn', { type: 'button', id: 'da-capo', testo: 'Try again', onclick: daCapo }),
      opz.sessione && q.s > 0 && el('button.btn', { type: 'button', id: 'ripassa-ora', testo: 'Review now', onclick: () => apriSessione('review') }),
      opz.sessione && opz.sessione.tipo === 'ten' && el('button.btn', { type: 'button', id: 'altre-dieci', testo: '10 more sentences', onclick: () => apriSessione('ten', opz.sessione.lezione) }),
      opz.sessione && opz.sessione.tipo === 'mixed' && el('button.btn', { type: 'button', id: 'altra-mista', testo: 'Another mixed session', onclick: () => apriSessione('mixed') }))];
}

// elencoFrasi(chiave, voci, opz): una frase alla volta con la striscia e la fine; per un esercizio intero, da 700 px, tutte le frasi insieme
function elencoFrasi(chiave, voci, opz) {
  const fatte = voci.filter(v => controllate.has(v.frase.id)), giuste = fatte.filter(v => controllate.get(v.frase.id).esito === 'ok').length;
  const daCapo = () => { pulisci(voci); posizioni[chiave] = 0; disegna(); scrollTo(0, 0); };
  if (insieme() && !opz.sessione) {
    let ultimo = null;
    return [
      ...voci.flatMap(v => { const testa = v.gruppo !== ultimo ? intestazione(v.gruppo) : []; ultimo = v.gruppo; return [...testa, bloccoFrase(v, { ...opz, pulsanti: true, numero: true })]; }),
      el('div.fondo', {},
        el('span.mono.cresce', { testo: fatte.length + ' of ' + voci.length + ' checked, ' + giuste + ' right' }),
        el('button.btn', { type: 'button', id: 'da-capo', testo: 'Clear', onclick: daCapo }),
        el('button.btn', { type: 'button', id: 'tutte-chiavi', testo: 'Show all keys', onclick: () => { voci.filter(v => !controllate.has(v.frase.id)).forEach(v => mostraChiave(v, opz.ripasso)); poi(); } }),
        el('button.btn.principale', { type: 'button', id: 'controlla-tutte', testo: 'Check all', onclick: () => { voci.filter(v => !controllate.has(v.frase.id) && quanti(v.frase).some(g => scritto(v.frase.id, g).trim() !== '')).forEach(v => verifica(v, opz.ripasso)); poi(); } }))];
  }
  const i = posizioni[chiave] || 0;
  if (i >= voci.length) return fineFrasi(chiave, voci, opz, daCapo);
  const v = voci[i], stato = controllate.get(v.frase.id), ultima = i + 1 >= voci.length;
  const avanti = () => { posizioni[chiave] = i + 1; ultimoCampo = null; disegna(); scrollTo(0, 0); const c = document.querySelector('#vista .frase .casella:not([readonly])'); if (c && largo()) c.focus(); };
  return [
    el('div.passo-testa', {}, lineaSessione(voci, i, false), el('span.mono.conto', { id: 'conto', testo: (i + 1) + ' / ' + voci.length })),
    ...intestazione(v.gruppo),
    bloccoFrase(v, { ...opz, invio: stato && stato.esito !== 'vedi' ? avanti : null }),
    el('div.fondo', {}, !stato ? [
      el('button.btn', { type: 'button', id: 'mostra-chiave', testo: 'Show key', onclick: () => { mostraChiave(v, opz.ripasso); poi(); } }),
      el('button.btn.principale.cresce', { type: 'button', id: 'controlla', onclick: () => { verifica(v, opz.ripasso); poi(); } }, el('span', { testo: 'Check' }), icona('avanti'))]
      : stato.esito !== 'vedi' && el('button.btn.principale.cresce', { type: 'button', id: 'avanti', onclick: avanti }, el('span', { testo: ultima ? 'Finish' : 'Next sentence' }), icona('avanti')))];
}

// ---------- un esercizio: le frasi di un gruppo, nello stesso ordine della scheda ----------
function vistaEsercizio(idGruppo) {
  const trovato = gruppoDi(idGruppo);
  if (!trovato) return [el('section.cornice', {}, el('p', { testo: 'This exercise is not here any more.' }), el('a.btn', { href: '#practice', testo: 'Back to Practice' }))];
  const voci = trovato.gruppo.frasi.map(f => indiceFrasi().get(f.id));
  const corpo = elencoFrasi('g-' + idGruppo, voci, { ripasso: false });
  return largo() ? [el('div.due.esercizio', {}, el('aside.lato.cornice', { 'aria-label': 'Exercises of this lesson' }, el('p.etichetta', { testo: nomeLezione(trovato.lezione) }), elencoGruppi(trovato.lezione, idGruppo)), el('div.colonna', {}, corpo))] : corpo;
}

// ---------- una sessione: dieci frasi di una lezione, il ripasso, la mista ----------
const TITOLI_SESSIONE = { ten: '10 sentences', review: 'Review', mixed: 'Mixed session' };
function apriSessione(tipo, idLezione) {
  const lezione = lezioneDi(idLezione) || lezioneDiOggi(D);
  const ids = tipo === 'review' ? componiRipasso(D) : tipo === 'ten' ? dieciFrasi(D, lezione) : estrai(mista.quante, { tipi: [...mista.tipi], lezioni: [...mista.lezioni] });
  if (!ids.length) { avviso(tipo === 'review' ? 'Nothing to review' : 'No sentences with these choices'); return; }
  sessione = { tipo, ids, lezione: lezione.id };
  pulisci(ids.map(id => indiceFrasi().get(id)));
  posizioni.sessione = 0;
  ultimoCampo = null;
  if (location.hash === '#session/' + tipo) { disegna(); scrollTo(0, 0); } else location.hash = '#session/' + tipo;
}
function vistaSessione(tipo) {
  if (!sessione || sessione.tipo !== tipo) return [el('section.cornice', {}, el('p', { testo: 'This session is over.' }), el('a.btn', { href: '#practice', testo: 'Back to Practice' }))];
  return elencoFrasi('sessione', sessione.ids.map(id => indiceFrasi().get(id)), { ripasso: tipo === 'review', sessione });
}
function titoloEsercizio(idGruppo) { const t = gruppoDi(idGruppo); return t ? t.gruppo.n + ' ' + t.gruppo.titolo : 'Exercise'; }
