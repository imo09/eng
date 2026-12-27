// IMPOSTAZIONI E GUIDA. Le Impostazioni si aprono solo dall'ingranaggio in barra (Regola R3); la Guida dalle Impostazioni e dalle "i" (R5).

const TEMI = [['auto', 'Automatic'], ['chiaro', 'Light'], ['scuro', 'Dark']];
const AVVII = [['tempo', 'Timed'], ['tocco', 'On tap'], ['no', 'Off']];   // le tre scelte della Regola R1
const nomeDi = (elenco, valore) => elenco.find(([v]) => v === valore)[1];

function vistaImpostazioni() {
  const daParte = datiDaParte();
  return [
    conSegno('tema', sezione('aspetto', 'Look', 'Theme: ' + nomeDi(TEMI, D.imp.tema).toLowerCase(),
      campo('Theme', info('tema'), segmenti('tema', 'Theme', TEMI, D.imp.tema, v => imposta('tema', v))),
      campo('Opening screen', info('avvio'), segmenti('avvio', 'Opening screen', AVVII, D.imp.avvio, v => imposta('avvio', v))))),

    conSegno('info', sezione('aiuto', 'Help', D.imp.aiuti ? 'Icons on' : 'Icons off',
      el('div.riga', {}, el('span.etichetta', { testo: 'Help icons' }), info('aiuti'), el('span.cresce'),
        interruttore('aiuti', 'Help icons', D.imp.aiuti, v => imposta('aiuti', v))),
      el('a.btn', { href: '#guida', id: 'apri-guida', testo: 'Open the Guide' }))),

    conSegno('sync', sezioneSync()),

    conSegno('dati', sezione('dati', 'Data', riassuntoDati(D) + (salvatoAlle ? ', saved ' + ora(salvatoAlle) : ''),
      campo('Backup copy', info('copia'), el('div.azioni', {},
        el('button.btn', { type: 'button', id: 'esporta', testo: 'Export', onclick: () => esporta() }),
        el('button.btn', { type: 'button', id: 'importa', testo: 'Import', onclick: importa }))),
      daParte !== null && el('div.riga', {}, el('span.etichetta.cresce', { testo: 'Data set aside' }),
        el('button.btn', { type: 'button', id: 'scarica-da-parte', testo: 'Download the data', onclick: () => scaricaDaParte(daParte) })))),

    // versione e firma in fondo (R2, R7): lo stesso numero della schermata di avvio, perché arriva dalla stessa fonte (R11).
    // Se una versione nuova aspetta, qui resta il pulsante per passarci anche dopo che l'avviso è andato via (R9).
    el('footer.piede', {}, el('span', { testo: '{{NOME}}' }), el('span.mono', { id: 'versione', testo: 'version {{VERSIONE}}' }), el('b', { testo: 'nautargo' }),
      aggiorna && el('button.btn', { type: 'button', id: 'aggiorna', testo: 'Update to the new version', onclick: aggiorna }))
  ];
}

// La Guida mostra per esteso le stesse voci delle "i" (40-aiuto.js). Con una chiave si apre su quella voce:
// lì la frase breve non si ripete, perché chi arriva da "Approfondisci" l'ha appena letta nel riquadro.
function vistaGuida(chiave) {
  return Object.entries(AIUTO).map(([nome, voce]) =>
    el('details.sezione.scheda', { id: 'guida-' + nome, open: nome === chiave },
      el('summary', {}, el('span.sezione-titolo.cresce', { testo: voce.titolo }), icona('freccia')),
      el('div.sezione-corpo', {}, nome !== chiave && el('p', { testo: voce.breve }),
        PARAGRAFI.filter(([parte]) => voce[parte]).map(([parte, titolo]) => el('p', {}, el('b', { testo: titolo + '. ' }), voce[parte])))));
}

// ---------- copia di sicurezza (Buona prassi B22, versione minima) ----------

function esporta(nomeFile = '{{NOME}}-copia-' + giorno() + '.json') {
  scarica(nomeFile, pacchetto(D));
  avviso('Copy exported: ' + nomeFile);
}

function scaricaDaParte(grezzo) { scarica('{{NOME}}-dati-da-parte-' + giorno() + '.txt', grezzo, 'text/plain'); }

// Importa: si sceglie il file, l'app dice che cosa cambierebbe, poi si sceglie fra Unisci e Sostituisci (errore E11).
// In tutti e due i casi prima si esporta una copia dei dati di adesso: è da lì che si torna indietro quando "Annulla" non c'è più.
function importa() {
  if (document.getElementById('scelta-file')) document.getElementById('scelta-file').remove();
  const scelta = el('input', { type: 'file', id: 'scelta-file', hidden: true, accept: '.json,.txt,application/json', onchange: async () => {
    scelta.remove();
    let nuovi;
    try { nuovi = apriPacchetto(await scelta.files[0].text()); }
    catch (errore) { avviso(errore.message, { durata: 6 }); return; }   // il messaggio dice che cosa non va nel file
    const novita = novitaUnione(D, nuovi);
    const f = finestra('Import',
      el('h2', { testo: 'Import' }),
      el('p', { testo: `In the file: ${riassuntoDati(nuovi)}. Here: ${riassuntoDati(D)}.` }),
      el('p', { testo: novita ? `Merge: ${novita}. The rest does not change.` : 'The file brings nothing new: there is nothing to merge.' }),
      el('p', { testo: 'Replace: only the content of the file stays. In both cases a copy of the present data is exported first.' }),
      el('div.azioni', {},
        el('button.btn', { type: 'button', testo: 'Cancel', onclick: () => f.close() }),
        el('button.btn', { type: 'button', id: 'sostituisci', testo: 'Replace', onclick: () => { f.close(); applicaImportazione(nuovi, true); } }),
        novita !== '' && el('button.btn.principale', { type: 'button', id: 'unisci', testo: 'Merge', onclick: () => { f.close(); applicaImportazione(nuovi, false); } })));
  } });
  document.body.append(scelta);
  scelta.click();
}

function applicaImportazione(nuovi, sostituisci) {
  const prima = D;
  esporta('{{NOME}}-prima-di-importare-' + giorno() + '.json');   // la copia di sicurezza, sempre (B22)
  D = sostituisci ? nuovi : unisciDati(D, nuovi);
  const rifai = () => { const riuscito = salva(); applicaPreferenze(); disegna(); return riuscito; };
  const esito = rifai() ? (sostituisci ? 'Data replaced' : 'Data merged') : (sostituisci ? 'Replaced, not saved' : 'Merged, not saved');   // non dice "fatto" se il salvataggio non è riuscito
  const segno = modifiche;
  // "Annulla" rimette i dati di prima, ma solo finché non sono cambiati ancora (qui o in un'altra scheda):
  // dopo, tornare alla fotografia cancellerebbe quelle modifiche. Resta la copia esportata.
  avviso(esito, { azione: { testo: 'Undo', fai: () => {
    if (modifiche !== segno) { avviso('Too late to undo: use the copy', { durata: 6 }); return; }
    D = prima;
    rifai();
  } } });
}
