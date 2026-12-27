// PAROLE NEI TESTI: le parole della raccolta (PAROLE in dati/lezioni.js) sono toccabili nella teoria e nelle frasi.
// Un tocco apre la loro scheda accanto alla parola: suoni, significato, esempio, note.
// L'app segue l'inglese britannico: il suono britannico viene sempre per primo, e ciò che è di un'altra varietà porta la sua etichetta (American).
// Il generatore mette nei testi <button class="termine" data-w="maths">; qui c'è solo ciò che succede al tocco.
// Il riquadro è quello delle "i" (50-interfaccia.js): si chiude toccando fuori, con Esc o toccando di nuovo la parola.

const vocePerId = id => PAROLE.find(v => v.id === id);

// Le varietà dell'inglese nelle etichette dei suoni. La britannica è quella dell'app; le altre si riconoscono a vista (etichetta piena).
// Le altre etichette dei dati (weak, strong, noun, verb...) non sono varietà: dicono quale forma o quale parola si sta pronunciando.
const VARIETA = ['British', 'American', 'Australian', 'Canadian', 'Irish', 'Scottish'];
const altraVarieta = quale => VARIETA.includes(quale) && quale !== 'British';
// suoniInOrdine(suoni): il britannico per primo, poi le altre varietà; i suoni senza varietà (britannici, secondo le fonti) restano dove sono
function suoniInOrdine(suoni) {
  if (!suoni.some(([quale]) => VARIETA.includes(quale))) return suoni;
  const peso = ([quale]) => quale === 'British' ? 0 : altraVarieta(quale) ? 2 : 1;
  return [...suoni].sort((a, b) => peso(a) - peso(b));   // l'ordinamento è stabile: a pari peso resta l'ordine dei dati
}

// schedaParola(voce) -> gli elementi che la descrivono, uguali nel riquadro e nella schermata Words
function schedaParola(v) {
  return [
    v.suoni.length > 0 && el('ul.suoni', {}, suoniInOrdine(v.suoni).map(([quale, ipa]) => el('li', {}, quale && el('span.varieta' + (altraVarieta(quale) ? '.altra' : ''), { testo: quale }), el('span.ipa', { testo: ipa })))),
    ...v.sensi.map(s => el('div.senso', {},
      (s.p || s.cat) && el('p', {}, s.p && el('b', { testo: s.p + ' ' }), s.cat && el('span.tenue', { testo: s.cat })),
      s.def && el('p.en', { testo: s.def }), s.sin && el('p.tenue', { testo: 'Synonyms: ' + s.sin }), s.es && el('p.teoria.esempio', {}, pezzo('span', s.es)))),
    v.nota && el('p.nota', { testo: v.nota })
  ].filter(Boolean);
}
// le lezioni di una parola si mostrano con il loro numero sulla linea (1-17); il rimando porta alla lezione
const lezioniDellaParola = v => el('span.lezioni', {}, v.lez.map(lezioneDi).filter(Boolean).map(l => el('a.rimando.da', { href: '#study/' + l.id, 'aria-label': 'Open lesson ' + nomeLezione(l), testo: numeroLezione(l) })));

document.getElementById('vista').addEventListener('click', evento => {
  const parola = evento.target.closest('.termine');
  if (!parola) return;
  if (infoAperta) { chiudiInfo(); return; }
  const v = vocePerId(parola.dataset.w);
  if (!v) return;
  const riquadro = el('div.riquadro.scheda-parola', { role: 'dialog', 'aria-label': v.p, lang: 'en-GB', tabindex: '-1' },
    el('h3', { testo: v.p }), ...schedaParola(v),
    el('button.rimando', { type: 'button', id: 'in-words', testo: 'Open in Words', onclick: () => { parole.quali = 'words'; parole.lezione = ''; parole.testo = bozze.cerca = v.p; location.hash = '#words'; } }));
  (parola.closest('.teoria, .en') || parola).after(riquadro);
  parola.setAttribute('aria-expanded', 'true');
  infoAperta = { pulsante: parola, riquadro };
  mettiInfo();
  riquadro.focus({ preventScroll: true });
});
