// eng, bozza "Linea": una lezione sola (Articles, la numero 15 nel nuovo ordine 1-17) per provare identità e uso nuovi.
// Script semplici, nessuna libreria. I contenuti arrivano da lezione.js (LINEA, LEZIONE). I dati di chi studia stanno in "stato".

// ---------- correzione: le stesse regole del motore di eng (maiuscole, punteggiatura e contrazioni non contano; "-" vale Ø) ----------
function normalizza(testo) {
  return String(testo || '').toLowerCase().replace(/[\u2018\u2019\u02bc`]/g, '\'').replace(/[\u201c\u201d"]/g, '').replace(/[\u2013\u2014]/g, '-')
    .replace(/\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/\bshan't\b/g, 'shall not')
    .replace(/\blet's\b/g, 'let us').replace(/n't\b/g, ' not').replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will')
    .replace(/(\w{3})iz(e|es|ed|ing|ation)\b/g, '$1is$2')
    .replace(/[.,;:!?]/g, ' ').replace(/\s+/g, ' ').trim();
}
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

// ---------- contenuti ----------
// Le due frasi semplici di ogni regola, scelte a mano fra quelle degli esercizi: [id della frase, indizio da segnare nella frase].
// "via" è il percorso nelle due domande di Decide, solo dove l'albero vale davvero (non per suoni, frasi fatte, luoghi).
const PROVE = {
  'A17-a-meaning': { via: ['no', 'yes'], frasi: [['A17-7-1-1', 'idea'], ['A17-6-1-8', 'concert']] },
  'A17-a-an-sound': { frasi: [['A17-1-1-22', 'egg'], ['A17-1-1-21', 'unicorn']] },
  'A17-a-jobs': { frasi: [['A17-1-3-4', 'postman'], ['A17-5-1-12', 'electrician']] },
  'A17-the-known': { via: ['yes'], frasi: [['A17-1-3-6', 'garden'], ['A17-1-1-9', 'new hospital']] },
  'A17-the-defined': { via: ['yes'], frasi: [['A17-7-1-20', 'I gave you'], ['A17-7-1-15', 'I was looking for']] },
  'A17-the-unique': { via: ['yes'], frasi: [['A17-1-6-2', 'Internet'], ['A17-5-1-5', 'sky']] },
  'A17-no-general': { via: ['no', 'no'], frasi: [['A17-3-1-1', 'boys'], ['A17-6-1-4', 'Elephants']] },
  'A17-no-meals': { frasi: [['A17-2-1-21', 'lunch'], ['A17-7-1-21', 'Football']] },
  'A17-no-institutions': { frasi: [['A17-3-1-6', 'school'], ['A17-7-1-9', 'to visit her husband']] },
  'A17-no-names': { frasi: [['A17-3-1-19', 'President Bush'], ['A17-7-1-17', 'average']] },
  'A17-countries': { frasi: [['A17-4-1-9', 'Netherlands']] },
  'A17-landmarks': { frasi: [['A17-3-1-2', 'Amazon'], ['A17-5-1-13', 'Alps']] }
};
const TIPI = { gap: 'Gap fill', short: 'Choose one' };
const ARTICOLI = ['a', 'an', 'the', 'Ø'];
const FUORI_DAI_MISTI = ['A17-1-4', 'A17-1-5'];   // testi continui: hanno senso solo dentro il loro esercizio

const INDICE = new Map();   // id della frase -> { f, g }
for (const g of LEZIONE.gruppi) for (const f of g.frasi) INDICE.set(f.id, { f, g });
const TUTTE = [...INDICE.values()].map(v => v.f);
const DI_REGOLA = new Map();   // id della frase -> { riga, indizio }
for (const [riga, p] of Object.entries(PROVE)) for (const [id, indizio] of p.frasi) DI_REGOLA.set(id, { riga, indizio });

// La sintesi della lezione è HTML già pronto: qui si legge in gruppi di regole (domanda, numero, nome, formula, esempi).
const SINTESI = (() => {
  const d = document.createElement('div');
  d.innerHTML = LEZIONE.sintesi;
  const intro = d.querySelector('p').innerHTML, gruppi = [];
  let coda = '';
  for (const h of d.querySelectorAll('h4')) {
    const ul = h.nextElementSibling;
    if (ul && ul.querySelector('a.ref')) {
      gruppi.push({ titolo: h.textContent, righe: [...ul.children].map(li => {
        const ref = li.querySelector('a.ref'), id = ref.getAttribute('href').split('/').pop(), n = ref.textContent;
        ref.remove();
        return { id, n, domanda: li.querySelector('.k').innerHTML, nome: li.querySelector('.fm').textContent.trim(), formula: (li.querySelector('.f') || { innerHTML: '' }).innerHTML, esempi: [...li.querySelectorAll('.eg')].map(e => e.innerHTML) };
      }) });
    } else if (ul) coda += h.outerHTML + ul.outerHTML;
  }
  return { intro, gruppi, coda, righe: gruppi.flatMap(g => g.righe) };
})();
const rigaDi = id => SINTESI.righe.find(r => r.id === id);

// ---------- stato ----------
const CHIAVE = 'eng-bozza-linea';
const nuovoStato = () => ({ esiti: {}, letti: {}, vista: 'today', decide: { q1: null, q2: null }, fermata: LEZIONE.numero, aperta: null, piena: {}, prova: null, sessione: null, bozze: {}, cancella: false });
let stato = nuovoStato();
function salva() { try { localStorage.setItem(CHIAVE, JSON.stringify({ esiti: stato.esiti, letti: stato.letti })); } catch (e) { /* senza archivio la bozza funziona lo stesso, per questa visita */ } }
function carica() { try { const d = JSON.parse(localStorage.getItem(CHIAVE)); if (d && d.esiti && d.letti) { stato.esiti = d.esiti; stato.letti = d.letti; } } catch (e) { /* come sopra */ } }

const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
const mescola = v => { const a = [...v]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const largo = () => matchMedia('(min-width: 900px)').matches;
const conta = (n, uno, tanti) => n + ' ' + (n === 1 ? uno : tanti);
const sbagliate = () => TUTTE.filter(f => stato.esiti[f.id] === 0).map(f => f.id);
const giuste = () => TUTTE.filter(f => stato.esiti[f.id] === 1).map(f => f.id);
// Ripasso: le sbagliate (al massimo 8) più qualche giusta, sempre in minoranza. Nessuna scadenza: è una proposta.
function quoteRipasso() { const s = Math.min(8, sbagliate().length), g = Math.min(giuste().length, Math.max(1, Math.round(s / 3)), 3); return { s, g: s ? g : 0 }; }
const lette = () => SINTESI.righe.filter(r => stato.letti[r.id]).length;
const prossimaRegola = () => SINTESI.righe.find(r => !stato.letti[r.id]) || null;

const IC = {
  avanti: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
  chiudi: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  apri: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>'
};
const marchio = '<span class="marchio" aria-label="eng"><b aria-hidden="true">eng</b><i></i><s></s></span>';

// ---------- frasi: campi, tasti, esito ----------
function tastiPer(f) {
  if (f.tipo === 'short') return (f.fonte.match(/<em>(.*?)<\/em>/) || ['', ''])[1].split(' / ');
  return f.chiavi.flat().every(k => ARTICOLI.includes(k.toLowerCase()) || k === '-') ? ARTICOLI : null;
}
function testoFrase(f, risposta, indizio) {
  const dato = i => {
    const mio = risposta.date[i] || '';
    return risposta.spazi[i] ? `<span class="dato giusto">${esc(mio)}</span>` : `<span class="dato sbagliato"><del>${esc(mio || '?')}</del><ins class="ev-articolo">${esc(f.chiavi[i][0])}</ins></span>`;
  };
  if (f.tipo === 'short') return risposta ? f.fonte.replace(/<em>.*?<\/em>/, dato(0)) : f.fonte.replace(/<em>(.*?)<\/em>/, '<em class="ev-articolo">$1</em>');
  let segnato = false;
  return f.parti.map(p => {
    if (typeof p === 'number') {
      if (risposta) return dato(p);
      const id = `r-${f.id}-${p}`, lungo = Math.max(...f.chiavi[p].map(k => k.length)) > 5;
      return `<input class="spazio${lungo ? ' largo' : ''}" id="${id}" data-frase="${f.id}" aria-label="Gap ${p + 1}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(stato.bozze[id] || '')}">`;
    }
    let t = p.replace(/\n/g, '<br>');
    if (risposta && indizio && !segnato && t.includes(indizio)) { t = t.replace(indizio, `<span class="ev-nome">${indizio}</span>`); segnato = true; }
    return t;
  }).join('');
}
function viaDi(f) {
  const r = DI_REGOLA.get(f.id), via = r && PROVE[r.riga].via;
  if (!via) return '';
  const passi = [['Do we know which one?', via[0]], ['One countable thing?', via[1]]].filter(p => p[1]);
  return `<div class="percorso via" role="img" aria-label="${passi.map(p => p[0] + ' ' + p[1]).join('. ')}. So: ${esc(f.mostra)}">`
    + passi.map(p => `<div class="fermata"><span class="anello"></span><div class="corpo"><span>${p[0]}</span><strong>${p[1] === 'yes' ? 'Yes' : 'No'}</strong></div></div>`).join('')
    + `<div class="fermata"><span class="capolinea"></span><div class="corpo"><span class="esito">${esc(f.mostra)}</span></div></div></div>`;
}
// bloccoFrase(f, risposta, { conVerifica, conRimando }): la frase con i campi, oppure con l'esito e il perché
function bloccoFrase(f, risposta, opz = {}) {
  const regola = DI_REGOLA.get(f.id);
  if (!risposta) {
    const tasti = tastiPer(f), scelto = stato.bozze[`r-${f.id}-0`];
    return `<div class="frase" data-frase="${f.id}"><p class="en">${testoFrase(f, null)}</p>`
      + (tasti ? `<div class="tasti" role="group" aria-label="Answers">${tasti.map(t => `<button type="button" class="tasto" data-az="tasto" data-id="${f.id}" data-t="${esc(t)}"${f.tipo === 'short' ? ` aria-pressed="${scelto === t}"` : ''}>${esc(t)}</button>`).join('')}</div>` : '<p class="tenue">Type - where nothing is needed.</p>')
      + (opz.conVerifica ? `<div class="azioni"><button type="button" class="btn piccolo" data-az="verifica" data-id="${f.id}">Check</button></div>` : '') + '</div>';
  }
  const riga = regola && rigaDi(regola.riga);
  return `<div class="frase"><p class="en">${testoFrase(f, risposta, regola && regola.indizio)}</p>`
    + `<div class="verdetto ${risposta.giusta ? 'giusto' : 'sbagliato'}"><strong>${risposta.giusta ? 'Right' : 'Not quite'}</strong>${risposta.giusta ? '' : `<button type="button" class="testo-btn" data-az="giusta" data-id="${f.id}">Mark as right</button>`}</div>`
    + (f.perche ? `<p class="en" style="font-size: 18px; line-height: 1.45">${esc(f.perche)}</p>` : '') + viaDi(f)
    + (opz.conRimando && riga ? `<button type="button" class="rimando" data-az="regola" data-id="${riga.id}"><span class="mono">${riga.n}</span><span>${esc(riga.nome)}</span>${IC.apri}</button>` : '') + '</div>';
}
function leggiRisposta(f) {
  if (f.tipo === 'short') return [stato.bozze[`r-${f.id}-0`] || ''];
  return f.chiavi.map((_, i) => { const c = document.getElementById(`r-${f.id}-${i}`); return c ? c.value : stato.bozze[`r-${f.id}-${i}`] || ''; });
}
function verifica(id) {
  const { f } = INDICE.get(id), date = leggiRisposta(f);
  if (date.every(d => normalizza(d) === '')) return null;
  const spazi = f.chiavi.map((v, i) => accetta(date[i], v)), giusta = spazi.every(Boolean);
  stato.esiti[id] = giusta ? 1 : 0;
  f.chiavi.forEach((_, i) => delete stato.bozze[`r-${id}-${i}`]);
  salva();
  return { date, spazi, giusta };
}

// ---------- Today ----------
function passoRipasso() {
  const q = quoteRipasso();
  if (!q.s) return `<div class="fermata passo ramo"><span class="anello"></span><span class="corpo"><span class="nome">Review</span><span class="dove tenue">Nothing to review yet. What you miss waits here, with no deadline.</span></span></div>`;
  return `<button type="button" class="fermata passo ramo" data-az="ripasso" style="--colore: var(--arancio)"><span class="anello"></span><span class="corpo"><span class="nome">Review</span><span class="dove">${conta(q.s, 'sentence', 'sentences')} you missed${q.g ? `, mixed with ${q.g} you got right` : ''}</span><span class="tempo">if you like</span></span></button>`;
}
function vistaToday() {
  const r = prossimaRegola(), n = stato.fermata, qui = n === LEZIONE.numero;
  return `<div class="testa">${marchio}<span class="mono">Draft: one lesson</span></div>
<div class="capo"><h1 class="grande">Today</h1><span class="mono">Grammar<br>lesson ${LEZIONE.numero} of ${LINEA.length}</span></div>
<div class="percorso">
<button type="button" class="fermata passo" data-az="leggi" style="--colore: var(--blu)"><span class="anello"></span><span class="corpo"><span class="nome">Read</span><span class="dove">${r ? `${r.n} ${esc(r.nome)}` : 'Every rule read. Open the lesson again when you like.'}</span><span class="tempo">${lette()} / ${SINTESI.righe.length}</span></span></button>
<button type="button" class="fermata passo" data-az="dieci" style="--colore: var(--verde)"><span class="anello"></span><span class="corpo"><span class="nome">Practise</span><span class="dove">10 sentences on ${esc(LEZIONE.titolo)}, new ones first</span><span class="tempo">${giuste().length} / ${TUTTE.length}</span></span></button>
${passoRipasso()}
</div>
<button type="button" class="btn principale" data-az="${r ? 'leggi' : 'dieci'}"><span>${r ? `Continue: read ${r.n}` : 'Practise 10 sentences'}</span>${IC.avanti}</button>
<section class="linee" aria-label="Lines">
<div class="colonna" style="gap: 4px">
<div class="linea-testa"><h2>Grammar</h2><span class="mono">${LINEA.length} lessons</span></div>
<div class="tratta" role="group" aria-label="Grammar lessons">${LINEA.map((t, i) => `<button type="button" data-az="fermata" data-n="${i + 1}" aria-pressed="${n === i + 1}" aria-label="${i + 1} ${esc(t)}"${i + 1 === LEZIONE.numero ? ' class="qui"' : ''}></button>`).join('')}</div>
<div class="numeri" aria-hidden="true">${LINEA.map((_, i) => `<span${i + 1 === LEZIONE.numero ? ' class="qui"' : ''}>${i + 1}</span>`).join('')}</div>
<div class="didascalia"><b>${n}</b><span><strong>${esc(LINEA[n - 1])}</strong><br><span class="tenue">${qui ? 'You are here. This lesson is in the draft.' : 'Not in this draft.'}</span></span></div>
</div>
<div class="colonna" style="gap: 4px">
<div class="linea-testa"><h2>Exam</h2><span class="mono">IELTS</span></div>
<div class="tratteggio" aria-hidden="true"></div>
<p class="tenue">The second line. Its stops arrive with the exam material.</p>
</div>
</section>
<div class="azioni"><button type="button" class="testo-btn" data-az="cancella">${stato.cancella ? 'Tap again to erase' : 'Erase my answers in this draft'}</button></div>`;
}

// ---------- Study ----------
function decide() {
  const { q1, q2 } = stato.decide, apre2 = q1 === 'no', SI = 'var(--inchiostro)', NO = 'var(--linea)';
  const a = q1 ? SI : NO, b = apre2 ? SI : NO, c = apre2 && q2 ? SI : NO, d = apre2 && q2 === 'no' ? SI : NO;
  const tasto = (q, v, premuto, spento) => `<button type="button" class="scelta" data-az="decide" data-q="${q}" data-v="${v}" aria-pressed="${premuto}"${spento ? ' disabled' : ''}>${v === 'yes' ? 'Yes' : 'No'}</button>`;
  const esito = q1 === 'yes' ? ['the', 'Where<span class="v">\'s</span> <span class="s">the</span> <span class="a">dog</span>?'] : apre2 && q2 === 'yes' ? ['a / an', '<span class="v">Is</span> there <span class="s">a</span> <span class="a">bank</span> near here?'] : apre2 && q2 === 'no' ? ['Ø', 'I <span class="v">don\'t like</span> <span class="s">Ø</span> <span class="a">fish</span>.'] : null;
  return `<section class="colonna" style="gap: 8px" aria-label="Decide">
<div class="linea-testa"><h2 class="titolo">Which article?</h2>${q1 ? '<button type="button" class="testo-btn" data-az="decide" data-q="0">Start again</button>' : ''}</div>
<div class="percorso decide">
<div class="fermata domanda" style="--sotto: ${a}"><span class="anello"></span><div class="corpo"><span class="q">Do we know which one?</span><div class="azioni">${tasto(1, 'yes', q1 === 'yes')}${tasto(1, 'no', q1 === 'no')}</div></div></div>
<div class="fermata${q1 === 'yes' ? ' raggiunto' : ''}" style="--sopra: ${a}; --sotto: ${b}; --braccio: ${q1 === 'yes' ? SI : NO}"><span class="braccio"></span><div class="corpo"><span class="quadrato"></span><span class="esito">the</span><span>specific</span><span class="mono se">if yes</span></div></div>
<div class="fermata domanda" style="--sopra: ${b}; --sotto: ${c}; --colore: ${b === SI || !q1 ? SI : 'var(--bordo)'}"><span class="anello"></span><div class="corpo"><span class="q"${q1 === 'yes' ? ' style="color: var(--tenue)"' : ''}>One countable thing?</span><div class="azioni">${tasto(2, 'yes', q2 === 'yes', q1 === 'yes')}${tasto(2, 'no', q2 === 'no', q1 === 'yes')}</div></div></div>
<div class="fermata${apre2 && q2 === 'yes' ? ' raggiunto' : ''}" style="--sopra: ${c}; --sotto: ${d}; --braccio: ${apre2 && q2 === 'yes' ? SI : NO}"><span class="braccio"></span><div class="corpo"><span class="quadrato"></span><span class="esito">a / an</span><span>one, not specific</span><span class="mono se">if yes</span></div></div>
<div class="fermata${apre2 && q2 === 'no' ? ' raggiunto' : ''}" style="--sopra: ${d}"><span class="capolinea"></span><div class="corpo"><span class="esito">Ø</span><span>plural or uncountable</span><span class="mono se">if no</span></div></div>
</div>
<div class="riquadro" aria-live="polite">${esito ? `<span class="mono">Example for ${esito[0]}</span><p class="en">${esito[1]}</p>` : '<p class="tenue">Answer the two questions: the line shows the way to the article. Sounds, fixed phrases and place names have their own rules below.</p>'}</div>
</section>`;
}
function pannelloProva() {
  const p = stato.prova;
  if (!p) return '<div class="riquadro"><span class="mono">Try now</span><p class="tenue">Choose Try on a rule: its sentences open here, next to the rule.</p></div>';
  const riga = rigaDi(p.riga), frasi = PROVE[p.riga].frasi.map(x => INDICE.get(x[0]).f), fatte = frasi.filter(f => p.risposte[f.id]);
  const dopo = SINTESI.righe.slice(SINTESI.righe.indexOf(riga) + 1).find(r => PROVE[r.id]);
  return `<section class="riquadro prova" id="prova" aria-label="Try now"><span class="mono">Try now: ${riga.n} ${esc(riga.nome)}</span>`
    + frasi.map(f => bloccoFrase(f, p.risposte[f.id], { conVerifica: true })).join('<hr style="width: 100%; border: 0; border-top: 1px dashed var(--bordo); margin: 4px 0">')
    + (fatte.length === frasi.length ? `<div class="azioni">${dopo ? `<button type="button" class="btn piccolo" data-az="prova" data-id="${dopo.id}">Next rule: ${dopo.n}</button>` : ''}<button type="button" class="testo-btn" data-az="chiudi-prova">Close</button></div>` : '') + '</section>';
}
function rigaRegola(r) {
  const p = PROVE[r.id], provate = p ? p.frasi.filter(x => stato.esiti[x[0]] !== undefined).length : 0;
  const segno = stato.letti[r.id] ? ' pieno' : provate ? ' mezzo' : '', inProva = stato.prova && stato.prova.riga === r.id;
  return `<article class="fermata regola" id="riga-${r.id}">
<button type="button" class="anello${segno}" data-az="letta" data-id="${r.id}" aria-pressed="${!!stato.letti[r.id]}" aria-label="${r.n} read"></button>
<div class="corpo"><p class="domanda-k">${r.domanda}</p><h3><span class="mono">${r.n}</span>${esc(r.nome)}</h3>${r.formula ? `<p class="f">${r.formula}</p>` : ''}${r.esempi.map(e => `<span class="en">${e}</span>`).join('')}
<div class="azioni">${p ? `<button type="button" class="btn piccolo" data-az="prova" data-id="${r.id}" aria-expanded="${!!inProva}">Try ${conta(p.frasi.length, 'sentence', 'sentences')}</button>` : ''}<button type="button" class="testo-btn" data-az="piena" data-id="${r.id}" aria-expanded="${!!stato.piena[r.id]}">${stato.piena[r.id] ? 'Close the full rule' : 'Full rule'}</button></div>
${inProva && !largo() ? pannelloProva() : ''}${stato.piena[r.id] ? `<div class="piena">${LEZIONE.sezioni[r.id].html}</div>` : ''}</div></article>`;
}
function vistaStudy() {
  return `<header class="colonna" style="gap: 10px"><div class="testa"><div><p class="mono">Grammar, lesson ${LEZIONE.numero} of ${LINEA.length}</p><h1 class="grande">${esc(LEZIONE.titolo)}</h1></div>${marchio}</div>
<p class="legenda">${LEZIONE.colori.filter(c => 'sav'.includes(c[1])).map(c => `<span><span class="${c[1]}">${esc(c[0])}</span></span>`).join('')}</p>
<p class="en" style="max-width: 34em">${SINTESI.intro}</p></header>
<div class="due"><div class="colonna">${decide()}
${SINTESI.gruppi.map(g => `<section class="gruppo"><h2>${esc(g.titolo)}</h2><div class="percorso">${g.righe.map(rigaRegola).join('')}</div></section>`).join('')}
<section class="coda">${SINTESI.coda}</section>
<button type="button" class="btn principale" data-az="dieci"><span>Practise 10 sentences</span>${IC.avanti}</button></div>
<aside class="lato">${largo() ? pannelloProva() : ''}</aside></div>`;
}

// ---------- Practice e sessioni ----------
function vistaPractice() {
  return `<div class="testa"><div><p class="mono">Grammar, lesson ${LEZIONE.numero}: ${esc(LEZIONE.titolo)}</p><h1 class="grande">Practice</h1></div>${marchio}</div>
<div class="percorso">
<button type="button" class="fermata passo" data-az="dieci" style="--colore: var(--verde)"><span class="anello"></span><span class="corpo"><span class="nome">10 sentences</span><span class="dove">From the whole lesson, new ones first</span><span class="tempo">${giuste().length} / ${TUTTE.length}</span></span></button>
${passoRipasso()}
</div>
<section class="gruppo"><h2>Exercises, in full</h2><div class="elenco">${LEZIONE.gruppi.map(g => {
    const fatte = g.frasi.filter(f => stato.esiti[f.id] !== undefined).length, ok = g.frasi.filter(f => stato.esiti[f.id] === 1).length;
    return `<button type="button" class="voce" data-az="gruppo" data-id="${g.id}"><span class="anello${ok === g.frasi.length ? ' pieno' : fatte ? ' mezzo' : ''}"></span><span class="nome">${g.n} ${esc(g.titolo)}<span class="mono">${TIPI[g.tipo]}, ${g.frasi.length} sentences</span></span><span class="conto">${ok} / ${g.frasi.length}</span></button>`;
  }).join('')}</div></section>`;
}
function apriSessione(tipo, idGruppo) {
  let frasi, titolo;
  if (tipo === 'ripasso') { const q = quoteRipasso(); frasi = mescola([...mescola(sbagliate()).slice(0, q.s), ...mescola(giuste()).slice(0, q.g)]); titolo = 'Review'; }
  else if (tipo === 'gruppo') { const g = LEZIONE.gruppi.find(x => x.id === idGruppo); frasi = g.frasi.map(f => f.id); titolo = g.n + ' ' + g.titolo; }
  else { const adatte = TUTTE.filter(f => !FUORI_DAI_MISTI.includes(INDICE.get(f.id).g.id)); frasi = [...mescola(adatte.filter(f => stato.esiti[f.id] === undefined)), ...mescola(adatte.filter(f => stato.esiti[f.id] !== undefined))].slice(0, 10).map(f => f.id); titolo = '10 sentences'; }
  if (!frasi.length) return;
  stato.sessione = { tipo, titolo, frasi, i: 0, risposte: {}, fine: false };
  vai('session');
}
function striscia(s) {
  if (s.frasi.length > 12) return `<div class="barra" role="img" aria-label="Sentence ${s.i + 1} of ${s.frasi.length}"><i style="width: ${Math.round(100 * (s.fine ? s.frasi.length : s.i) / s.frasi.length)}%"></i></div>`;
  return `<div class="striscia" role="img" aria-label="Sentence ${Math.min(s.i + 1, s.frasi.length)} of ${s.frasi.length}">${s.frasi.map((id, k) => { const r = s.risposte[id]; return `<span class="${r ? 'fatta ' + (r.giusta ? 'giusta' : 'errata') : ''}${!s.fine && k === s.i ? ' ora' : ''}"></span>`; }).join('')}</div>`;
}
function vistaSession() {
  const s = stato.sessione;
  if (!s) return vistaPractice();
  const testa = `<div class="riga-testa"><button type="button" class="bi" data-az="chiudi" aria-label="Close the session">${IC.chiudi}</button><h1>${esc(s.fine ? 'Session done' : s.titolo)}</h1>${s.fine ? '' : `<span class="conto">${s.i + 1} / ${s.frasi.length}</span>`}</div>${striscia(s)}`;
  if (s.fine) {
    const ok = s.frasi.filter(id => s.risposte[id] && s.risposte[id].giusta).length, perse = s.frasi.length - ok, q = quoteRipasso();
    return `${testa}<p class="grande" style="font-size: 46px">${ok} of ${s.frasi.length} right</p>
<p class="en">${perse ? `The ${conta(perse, 'sentence', 'sentences')} you missed ${perse === 1 ? 'waits' : 'wait'} in Review. No deadline: open it when you like.` : 'Nothing missed in this session.'}</p>
<div class="colonna" style="gap: 10px"><button type="button" class="btn principale" data-az="vai" data-v="today"><span>Back to Today</span>${IC.avanti}</button>
<div class="azioni">${q.s ? '<button type="button" class="btn" data-az="ripasso">Review now</button>' : ''}<button type="button" class="btn" data-az="dieci">10 more sentences</button></div></div>`;
  }
  const { f, g } = INDICE.get(s.frasi[s.i]), r = s.risposte[f.id], ultima = s.i === s.frasi.length - 1;
  return `${testa}<p class="istruzioni">${f.tipo === 'short' ? 'Choose the correct article.' : esc(g.istruzioni)}</p>
${g.testi.length ? `<div class="parole">${g.testi.map(t => `<p><strong>${esc(t.titolo)}:</strong> ${t.righe.map(esc).join(' ')}</p>`).join('')}</div>` : ''}
${bloccoFrase(f, r, { conRimando: true })}
<div class="fondo">${r ? `<button type="button" class="btn principale" id="prossima" data-az="prossima"><span>${ultima ? 'Finish' : 'Next sentence'}</span>${IC.avanti}</button>` : `<button type="button" class="btn principale" data-az="verifica" data-id="${f.id}"><span>Check</span>${IC.avanti}</button>`}</div>`;
}

// ---------- disegno e azioni ----------
const VISTE = { today: vistaToday, study: vistaStudy, practice: vistaPractice, session: vistaSession };
function disegna(porta) {
  if (!VISTE[stato.vista] || (stato.vista === 'session' && !stato.sessione)) stato.vista = 'today';
  document.body.dataset.vista = stato.vista;
  for (const a of document.querySelectorAll('#sezioni a')) { if (a.dataset.v === stato.vista || (stato.vista === 'session' && a.dataset.v === 'practice')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  document.getElementById('vista').innerHTML = VISTE[stato.vista]();
  if (porta) { const e = document.getElementById(porta); if (e) e.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
}
function vai(vista, porta) {
  stato.vista = vista; stato.cancella = false;
  if (location.hash !== '#' + vista) history.replaceState(null, '', '#' + vista);
  disegna(porta);
  if (!porta) scrollTo(0, 0);
}
function apriProva(id) {
  stato.prova = { riga: id, risposte: {} };
  disegna(largo() ? 'riga-' + id : 'prova');
}
const AZIONI = {
  vai: b => vai(b.dataset.v),
  leggi: () => { const r = prossimaRegola(); vai('study', r ? 'riga-' + r.id : null); },
  regola: b => { stato.sessione = null; vai('study', 'riga-' + b.dataset.id); },
  dieci: () => apriSessione('dieci'),
  ripasso: () => apriSessione('ripasso'),
  gruppo: b => apriSessione('gruppo', b.dataset.id),
  chiudi: () => { stato.sessione = null; vai('practice'); },
  fermata: b => { stato.fermata = Number(b.dataset.n); disegna(); },
  cancella: () => { if (!stato.cancella) { stato.cancella = true; disegna(); return; } const v = stato.vista; stato = nuovoStato(); stato.vista = v; salva(); disegna(); },
  decide: b => { const q = b.dataset.q; if (q === '0') stato.decide = { q1: null, q2: null }; else if (q === '1') stato.decide = { q1: b.dataset.v, q2: null }; else if (stato.decide.q1 === 'no') stato.decide.q2 = b.dataset.v; disegna(); },
  letta: b => { const id = b.dataset.id; if (stato.letti[id]) delete stato.letti[id]; else stato.letti[id] = 1; salva(); disegna(); },
  piena: b => { const id = b.dataset.id; stato.piena[id] = !stato.piena[id]; disegna(); },
  prova: b => { if (stato.prova && stato.prova.riga === b.dataset.id && !largo()) { stato.prova = null; disegna(); } else apriProva(b.dataset.id); },
  'chiudi-prova': () => { stato.prova = null; disegna(); },
  tasto: b => {
    const { f } = INDICE.get(b.dataset.id), t = b.dataset.t;
    if (f.tipo === 'short') { stato.bozze[`r-${f.id}-0`] = t; disegna(); return; }
    const campi = [...document.querySelectorAll(`.spazio[data-frase="${f.id}"]`)], campo = campi.find(c => c.classList.contains('attivo')) || campi.find(c => !c.value) || campi[0];
    campo.value = t; stato.bozze[campo.id] = t;
    campi.forEach(c => c.classList.remove('attivo'));
    const dopo = campi.find(c => !c.value);
    if (dopo) dopo.classList.add('attivo');
  },
  verifica: b => {
    const id = b.dataset.id, r = verifica(id);
    if (!r) { const c = document.querySelector(`.spazio[data-frase="${id}"]`); if (c) c.focus(); return; }
    if (stato.vista === 'session') { stato.sessione.risposte[id] = r; disegna(); const p = document.getElementById('prossima'); if (p) p.focus({ preventScroll: true }); return; }
    const p = stato.prova; p.risposte[id] = r;
    if (PROVE[p.riga].frasi.every(x => p.risposte[x[0]])) { stato.letti[p.riga] = 1; salva(); }
    disegna();
  },
  giusta: b => {
    const id = b.dataset.id, r = stato.vista === 'session' ? stato.sessione.risposte[id] : stato.prova.risposte[id];
    r.giusta = true; r.spazi = r.spazi.map(() => true); r.date = INDICE.get(id).f.chiavi.map(v => v[0]);
    stato.esiti[id] = 1; salva(); disegna();
  },
  prossima: () => { const s = stato.sessione; if (s.i === s.frasi.length - 1) s.fine = true; else s.i++; disegna(); scrollTo(0, 0); const c = document.querySelector('.spazio'); if (c && largo()) c.focus(); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-az]');
  if (!b || b.disabled) return;
  if (b.tagName === 'A') e.preventDefault();
  if (b.dataset.az !== 'cancella') stato.cancella = false;
  AZIONI[b.dataset.az](b);
});
document.addEventListener('input', e => { if (e.target.classList.contains('spazio')) stato.bozze[e.target.id] = e.target.value; });
document.addEventListener('focusin', e => { if (e.target.classList.contains('spazio')) { document.querySelectorAll('.spazio.attivo').forEach(c => c.classList.remove('attivo')); e.target.classList.add('attivo'); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('spazio')) { e.preventDefault(); AZIONI.verifica({ dataset: { id: e.target.dataset.frase } }); } });
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VISTE[v] && v !== stato.vista) { stato.vista = v; disegna(); } });
matchMedia('(min-width: 900px)').addEventListener('change', () => disegna());

// ---------- avvio: i dati salvati, poi quello che la pagina aveva prima di un aggiornamento ----------
function avvia(prima) {
  carica();
  if (prima && prima.esiti) stato = Object.assign(nuovoStato(), prima);
  else if (VISTE[location.hash.slice(1)]) stato.vista = location.hash.slice(1);
  disegna();
}
const caldo = window.claude && window.claude.hot;
if (caldo && caldo.snapshot) caldo.snapshot(() => stato);
if (caldo && caldo.ready) caldo.ready(avvia); else avvia(caldo && caldo.data);
