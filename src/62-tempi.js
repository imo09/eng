// TENSES: i dodici tempi verbali in una vista sola, attiva o passiva. È una schermata della parte Grammar, richiamabile da ogni punto
// con l'icona nella testata, accanto all'ingranaggio (#tenses). I contenuti stanno in dati/tempi.js (TEMPI), scritti partendo dalla scheda di Drive.
// Stretta: un tempo alla volta (Past, Present, Future), i quattro aspetti come fermate di una linea. Da 1100 px, con "All": la griglia tempi per aspetti.
// Active / Passive cambia forma, esempi e nota di ogni tempo; usi, linee del tempo e parole segnale restano gli stessi, nello stesso ordine.

ICONE.tempi = 'M3 12h17.5M17.5 8.5L21 12l-3.5 3.5M7 9v6M12 9v6';

const tempi = { fuoco: '', voce: 'active' };   // fuoco vuoto: non ancora scelto, decide la larghezza dello schermo
const grigliaTempi = () => innerWidth >= 1100;
addEventListener('resize', (() => { let prima = grigliaTempi(); return () => { if (grigliaTempi() !== prima) { prima = grigliaTempi(); if (D && document.body.dataset.vista === 'tenses') disegna(); } }; })());

// ---------- la linea del tempo di un uso: un disegno largo 240, con "now" al centro. I colori sono classi che rimandano ai ruoli (15-eng.css) ----------
const ADESSO = 120, QUOTA = 30;
function onda(x1, x2, y, ampiezza) {
  let d = `M${x1} ${y}`, su = true;
  for (let x = x1; x < x2; x += 6) { const dopo = Math.min(x + 6, x2); d += ` Q${(x + dopo) / 2} ${su ? y - ampiezza : y + ampiezza} ${dopo} ${y}`; su = !su; }
  return d;
}
const scritta = (x, y, testo, classe) => `<text x="${x}" y="${y}" text-anchor="middle" class="${classe}">${testo}</text>`;
function lineaDelTempo(s, etichetta) {
  const y = QUOTA, r = s.small ? 4 : 6;
  let d = `<svg viewBox="0 0 240 54" role="img" aria-label="${etichetta}"><path class="t-asse" d="M8 ${y}H226"/><path class="t-punta" d="M226 ${y - 4}L234 ${y}L226 ${y + 4}Z"/>`
    + `<path class="t-ora" d="M${ADESSO} 10V42"/>${scritta(ADESSO, 52, 'now', 't-ora-testo')}`;
  if (s.bar) d += `<path class="t-barra" d="M${s.bar[0]} ${y}H${s.bar[1]}"/>`;
  if (s.wave) d += `<path class="t-onda" d="${onda(s.wave[0], s.wave[1], y, 5)}"/>`;
  for (const w of s.waves || []) d += `<path class="t-onda" d="${onda(w[0], w[1], y + w[2], 3.5)}"/>`;
  if (s.dotted) d += `<path class="t-piano" d="M${s.dotted[0]} ${y - 9}H${s.dotted[1] - 8}"/><path class="t-aus-pieno" d="M${s.dotted[1] - 9} ${y - 13}L${s.dotted[1] - 3} ${y - 9}L${s.dotted[1] - 9} ${y - 5}Z"/>`;
  if (s.arrow) { const [a, b] = s.arrow; d += `<path class="t-arco" d="M${a} ${y - 7}Q${(a + b) / 2} ${y - 22} ${b - 3} ${y - 7}"/><path class="t-aus-pieno" d="M${b - 9} ${y - 11}L${b - 2} ${y - 6}L${b - 10} ${y - 4}Z"/>`; }
  if (s.brace) { const [a, b, testo] = s.brace; d += `<path class="t-durata" d="M${a} ${y - 9}V${y - 15}H${b}V${y - 9}"/>${scritta((a + b) / 2, y - 19, testo, 't-aus-testo')}`; }
  if (s.tag) d += scritta(s.tag[0], y - 12, s.tag[1], 't-aus-testo');
  if (s.ref) d += `<path class="t-riferimento" d="M${s.ref} ${y - 11}V${y + 11}"/>`;
  for (const x of s.x || []) d += `<path class="t-x" d="M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}"/>`;
  return pezzo('span.tl', d + '</svg>');
}
// i segni della legenda, uno per voce di TEMPI.segni
const SEGNI = {
  x: '<path class="t-x" d="M17 4L29 16M29 4L17 16"/>', onda: `<path class="t-onda" d="${onda(5, 41, 10, 4)}"/>`, riferimento: '<path class="t-riferimento" d="M23 2V18"/>',
  barra: '<path class="t-barra" d="M6 10H40"/>', durata: '<path class="t-durata" d="M6 16V6H40V16"/>', piano: '<path class="t-piano" d="M4 10H34"/><path class="t-aus-pieno" d="M33 6L40 10L33 14Z"/>',
  adesso: '<path class="t-ora" d="M23 1V19"/>'
};

// rimandoRegola('A01/A01-past-simple') -> il collegamento alla regola delle lezioni, solo se quella sezione c'è
function rimandoRegola(dove, id) {
  const [codice, sezione] = (dove || '').split('/'), lezione = lezioneDi(codice), trovata = lezione && sezioniDi(lezione).find(s => s.id === sezione);
  return trovata && el('a.rimando.t-rimando', { id, href: '#study/' + dove }, 'Rule: ' + nomeRegola(lezione, trovata).titolo + ', lesson ' + numeroLezione(lezione), icona('apri'));
}

// una forma verbale: nome, forma (o formula e forma del passivo), i suoi usi con linea del tempo ed esempi, le parole segnale, la nota del passivo, il rimando
function cellaTempo(chiave, aspetto, passiva, posto) {
  const f = TEMPI.forme[chiave], p = f.passivo, usi = passiva ? p.usi : f.usi;
  return el('article.fermata.t-cella' + posto, { id: 'tempo-' + chiave, lang: 'en-GB' }, anello(),
    el('div.corpo', {},
      el('h3.t-nome', { testo: f.nome + (passiva ? ' passive' : '') }),
      passiva ? el('p.fm.t-formula', { testo: p.formula }) : el('p.t-nota', { testo: aspetto.nota }),   // la nota dell'aspetto descrive la forma attiva: nel passivo al suo posto c'è la formula
      pezzo('p.en.t-forma', passiva ? p.forma : f.forma),
      el('ul.t-usi', {}, usi.map((u, i) => el('li', {},
        el('span.k', { testo: u.titolo }),
        f.usi[i] && lineaDelTempo(f.usi[i].disegno, f.nome + ': ' + f.usi[i].titolo),
        u.esempi.map(e => pezzo('span.en.eg', e))))),
      el('p.t-segnali', {}, el('span.occhiello', { testo: 'Signal words' }), el('span.en', {}, f.segnali.split(', ').flatMap((s, i) => [i > 0 && ', ', el('span.s', { testo: s })]))),
      passiva && p.nota && el('p.t-avviso', { testo: p.nota }),
      rimandoRegola(passiva ? p.regola : f.regola, 'regola-' + chiave)));
}

function vistaTempi() {
  const passiva = tempi.voce === 'passive', fuoco = tempi.fuoco || (grigliaTempi() ? 'all' : 'past');
  const colonne = TEMPI.tempi.filter(([id]) => fuoco === 'all' || id === fuoco), ultimo = TEMPI.aspetti.length - 1;
  return [
    el('div.capo-lezione', {}, el('p.mono', { testo: 'Grammar, all tenses' }), el('h2.grande', { testo: 'Tenses' })),
    el('p.tenue', { lang: 'en-GB', testo: TEMPI.guida }),
    el('div.t-comandi', {},
      el('div.riga', {}, segmenti('voce', 'Voice', [['active', 'Active'], ['passive', 'Passive']], tempi.voce, v => { tempi.voce = v; disegna(); }), info('tempi')),
      segmenti('tempo', 'Time', [['all', 'All'], ...TEMPI.tempi], fuoco, v => { tempi.fuoco = v; disegna(); })),
    passiva && el('p.t-passivo', { id: 'nota-passivo', lang: 'en-GB', testo: TEMPI.passivo }),
    el('p.legenda', { lang: 'en-GB', 'aria-label': 'Colours' }, [['auxiliary', 'a'], ['main verb', 'v'], ['signal word', 's']].map(([parola, classe]) => el('span', {}, el('span.' + classe, { testo: parola })))),
    sezione('segni-tempi', 'Key', 'Timeline symbols', el('ul.t-segni', { lang: 'en-GB' }, TEMPI.segni.map(([segno, nome]) =>
      el('li', {}, pezzo('span.tl', `<svg viewBox="0 0 46 20" aria-hidden="true">${SEGNI[segno]}</svg>`), nome)))),
    el('div.tempi', { id: 'tempi', 'data-fuoco': fuoco, 'data-voce': tempi.voce },
      el('div.t-angolo', { 'aria-hidden': 'true' }),
      TEMPI.aspetti.map(a => el('div.t-riga', { lang: 'en-GB' }, el('b', { testo: a.nome }), el('span', { testo: a.nota }))),
      colonne.map(([id, nome]) => el('section.t-tempo', { id: 'tempi-' + id, 'aria-label': nome },
        el('h2.t-col', {}, anello(), el('span', { testo: nome })),
        TEMPI.aspetti.map((a, i) => cellaTempo(id + '-' + a.id, a, passiva, i === 0 ? '.prima' : i === ultimo ? '.ultima' : '')))))
  ];
}
