// AVVIO: percorsi fra le schermate, disegno, partenza dell'app.

// ---------- percorsi ----------
// L'indirizzo dopo il # dice quale schermata mostrare: niente = Today, #study/A20, #study/A20/A20-although (una regola), #tenses, #words, #practice/A20,
// #ex/A20-1-2, #session/ten (anche review e mixed), #impostazioni, #guida, #guida/tema. I codici delle lezioni restano quelli interni.
// Così il tasto Indietro del telefono torna alla schermata precedente senza uscire dall'app (errore E2).
const VISTE = {
  '': { titolo: '{{NOME}}', vista: () => vistaOggi() },
  study: { titolo: 'Study', vista: codice => vistaStudio(codice) },
  tenses: { titolo: 'Tenses', vista: () => vistaTempi() },
  words: { titolo: 'Words', vista: () => vistaParole() },
  practice: { titolo: 'Practice', vista: codice => vistaPratica(codice) },
  ex: { titolo: idGruppo => titoloEsercizio(idGruppo), vista: idGruppo => vistaEsercizio(idGruppo) },
  session: { titolo: tipo => TITOLI_SESSIONE[tipo] || 'Session', vista: tipo => vistaSessione(tipo) },
  impostazioni: { titolo: 'Settings', vista: () => vistaImpostazioni() },
  guida: { titolo: 'Guide', vista: chiave => vistaGuida(chiave) }
};
const SEZIONI = { '': 'nav-oggi', study: 'nav-studio', tenses: 'nav-studio', words: 'nav-studio', practice: 'nav-pratica', ex: 'nav-pratica', session: 'nav-pratica' };   // quale voce della barra in basso è accesa
const percorso = () => { const [nome, ...resto] = location.hash.slice(1).split('/'), chiave = resto.length ? resto.join('/') : undefined; return VISTE[nome] ? [nome, chiave] : ['', undefined]; };

// disegna(): ricostruisce la schermata dai dati. Si chiama dopo ogni modifica.
// Ciò che si stava scrivendo nei campi non si perde: resta anche passando da un'altra schermata, finché il modulo non lo usa.
// Il fuoco torna sul controllo che lo aveva.
const bozze = {};   // testo dei campi, per id
try { Object.assign(bozze, JSON.parse(sessionStorage.getItem('{{NOME}}-bozze'))); sessionStorage.removeItem('{{NOME}}-bozze'); } catch (e) {}
function raccogliBozze() { for (const casella of document.querySelectorAll('#vista input[id], #vista textarea[id]')) bozze[casella.id] = casella.value; }
// ricarica(): quando la pagina deve ricaricarsi da sola (versione nuova), ciò che si stava scrivendo torna al suo posto
function ricarica() {
  raccogliBozze();
  try { sessionStorage.setItem('{{NOME}}-bozze', JSON.stringify(bozze)); } catch (e) {}
  location.reload();
}
function disegna() {
  const [nome, chiave] = percorso(), { vista } = VISTE[nome];
  const titolo = typeof VISTE[nome].titolo === 'function' ? VISTE[nome].titolo(chiave) : VISTE[nome].titolo;
  document.body.dataset.vista = nome || 'today';
  for (const voce of document.querySelectorAll('#sezioni a')) voce.id === SEZIONI[nome] ? voce.setAttribute('aria-current', 'page') : voce.removeAttribute('aria-current');
  const pagina = document.getElementById('vista'), fuoco = document.activeElement && document.activeElement.id;
  chiudiInfo();
  raccogliBozze();
  const t = document.getElementById('titolo');
  if (nome === '') t.replaceChildren(marchio()); else t.textContent = titolo;   // in Today il titolo è il marchio: il nome scritto con un tratto solo
  t.classList.toggle('nome-app', nome === '');
  document.title = nome === '' ? titolo : titolo + ' - {{NOME}}';
  document.getElementById('indietro').hidden = nome === '';
  document.getElementById('ingranaggio').hidden = nome === 'impostazioni' || nome === 'guida';   // dove non porterebbe altrove non c'è
  segnaCiclo();
  document.getElementById('tempi').hidden = nome === 'tenses' || nome === 'impostazioni' || nome === 'guida';   // i tempi verbali si richiamano da ogni schermata dell'app
  pagina.replaceChildren(...vista(chiave).filter(Boolean));
  for (const casella of pagina.querySelectorAll('input[id], textarea[id]')) if (bozze[casella.id]) casella.value = bozze[casella.id];
  if (fuoco && document.getElementById(fuoco)) document.getElementById(fuoco).focus();
}

// cambio di schermata: disegna e porta in cima, oppure sulla voce della Guida richiesta
function rotta() {
  const [nome, chiave] = percorso();
  if (nome === 'study') arrivoStudio(chiave);
  disegna();
  const voce = nome === 'guida' && chiave && document.getElementById('guida-' + chiave);
  const punto = voce || (nome === 'study' && chiave && chiave.includes('/') && document.getElementById(chiave.split('/')[1]));
  if (punto) punto.scrollIntoView(); else scrollTo(0, 0);
}

// Ogni passo dentro l'app porta il suo numero: "Indietro" in barra torna di un passo solo se quel passo esiste,
// altrimenti porta alla schermata principale. Mai fuori dall'app.
let passo = 0;
function segnaPasso() {
  if (!history.state) history.replaceState({ passo: passo + 1 }, '');
  passo = history.state.passo;
}
function indietro(evento) {
  evento.preventDefault();
  if (passo > 0) { history.back(); return; }
  history.replaceState({ passo: 0 }, '', '#');
  rotta();
}

// ---------- partenza ----------
function parti() {
  applicaPreferenze();
  passo = history.state.passo;
  addEventListener('hashchange', () => { segnaPasso(); rotta(); });
  document.getElementById('indietro').addEventListener('click', indietro);
  avviaSync();
  rotta();
  chiediProtezione();
}

// Dati salvati che non si leggono (Regola R10): l'app non riparte vuota. Dice che cosa è successo davvero e lascia scegliere.
// "Ricomincia" scrive sopra i dati vecchi: lo fa subito solo se una copia esiste (messa da parte, o scaricata adesso);
// altrimenti chiede un sì esplicito.
function recupero({ grezzo, daParte, piuNuovi }) {
  let scaricati = false;
  const scaricaGrezzi = () => { scaricaDaParte(grezzo); scaricati = true; };
  const riparti = () => {
    const adesso = leggiArchivio();   // un'altra scheda può aver già ricominciato: allora si prende ciò che c'è, senza sovrascrivere
    sbloccaArchivio();
    if (adesso.esito === 'ok') D = adesso.dati; else { D = datiNuovi(false); salva(); }
    parti();
  };
  document.getElementById('ingranaggio').hidden = true;
  document.getElementById('tempi').hidden = true;
  document.getElementById('vista').replaceChildren(el('section.scheda.recupero', { role: 'alert' },
    el('h2', { testo: piuNuovi ? 'Data from a newer version' : 'The saved data cannot be read' }),
    el('p', { testo: daParte ? 'Nothing was deleted: the data was set aside just as it is.'
      : 'Nothing was deleted, but there is no space to set a copy aside: download the data before you start again.' }),
    el('p', { testo: piuNuovi ? 'A newer version of the app wrote it: reload the page while online to update. Start again only if that is not enough.'
      : 'Download the data to keep it, then you can start again from zero.' }),
    el('div.azioni', {},
      el('button.btn.principale', { type: 'button', id: 'scarica-grezzi', testo: 'Download the data', onclick: scaricaGrezzi }),
      el('button.btn', { type: 'button', id: 'ricomincia', testo: 'Start again', onclick: () => {
        if (daParte || scaricati) { riparti(); return; }
        const f = finestra('Start again',
          el('h2', { testo: 'Delete the old data?' }),
          el('p', { testo: 'It was not set aside or downloaded: if you start again it is lost.' }),
          el('div.azioni', {},
            el('button.btn', { type: 'button', testo: 'Cancel', onclick: () => f.close() }),
            el('button.btn', { type: 'button', id: 'cancella', testo: 'Delete and start again', onclick: () => { f.close(); riparti(); } }),
            el('button.btn.principale', { type: 'button', id: 'scarica-prima', testo: 'Download the data', onclick: () => { scaricaGrezzi(); f.close(); } })));
      } }))));
}

function avvia() {
  document.getElementById('ingranaggio').append(icona('ingranaggio'));
  document.getElementById('tempi').append(icona('tempi'));
  document.getElementById('indietro').append(icona('indietro'));
  document.getElementById('ciclo').addEventListener('click', toccaCiclo);
  if (!history.state) history.replaceState({ passo: 0 }, '');   // il primo passo dentro l'app
  if (history.state.finestra) history.back();                   // pagina ricaricata con una finestra aperta: il suo passo in più si restituisce
  try { servizio(); } catch (e) { /* in una pagina ospitata dentro un riquadro il service worker può essere negato: l'app parte lo stesso */ }   // parte comunque: se i dati non si leggono, una versione nuova può ancora arrivare
  const letto = leggiArchivio();
  if (letto.esito === 'illeggibile') { recupero(letto); return; }
  D = letto.dati;
  if (letto.esito === 'chiuso') striscia('Storage denied: nothing is saved.',
    [{ testo: 'Export', fai: () => esporta() }, { testo: 'Retry', fai: () => location.reload() }], info('salvataggio'));
  parti();
}
avvia();
