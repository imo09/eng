// SINCRONIZZAZIONE CON DROPBOX (facoltativa): un solo file, /eng-dati.json, nella cartella che Dropbox riserva all'app.
// Un giro: scarica il file, lo unisce ai dati di qui (vale la voce più recente, 30-archivio.js), carica il risultato se il file era indietro.
// Le preferenze (tema, avvio, aiuti) restano di ogni dispositivo. Collegamento senza segreto (OAuth con PKCE): la chiave dell'app è pubblica.
// La chiave sta in versione.json, voce "dropbox". Vuota: la sincronizzazione è spenta e la regola di sicurezza non apre la rete.
//
// Quando: all'avvio, 5 secondi dopo una modifica, al ritorno della rete, tornando sull'app dopo almeno un minuto.
// Un file su Dropbox che non si legge non viene mai sovrascritto. Se due dispositivi caricano insieme, il secondo scarica di nuovo e riunisce.

const DROPBOX = { chiave: '{{DROPBOX}}', api: 'https://api.dropboxapi.com', file: 'https://content.dropboxapi.com/2/files/', accesso: 'https://www.dropbox.com/oauth2/authorize', nome: '/{{NOME}}-dati.json' };
const ATTESA = 5000, SCADENZA = 30000, RIPROVA_MIN = 60000, RIPROVA_MAX = 900000, FERMO_DA = 60000;
const CHIAVE_DROPBOX = '{{NOME}}-dropbox', CHIAVE_RITORNO = '{{NOME}}-dropbox-attesa';

const memoria = {   // il collegamento sta fuori dai dati dell'app: non finisce nelle copie esportate
  leggi(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  scrivi(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
let sync = { fase: 'fermo', errore: '' };   // fase: 'fermo' | 'giro' | 'rete' | 'errore'
let giroChiesto = '';   // chi aspetta di sapere com'è andata: 'tocco' (un pulsante), 'apertura' (il primo giro), '' nessuno
let giroInCorso = null, timerGiro = null, attesaGuasto = 0, firmaInviata = '', generazione = 0;

class Guasto extends Error { constructor(tipo, messaggio, attendi = 0) { super(messaggio); this.tipo = tipo; this.attendi = attendi; } }
const SCADUTO = 'Dropbox no longer accepts this connection. Connect again.';

const syncPossibile = () => { try { return !!DROPBOX.chiave && window.top === window.self && (location.protocol === 'https:' || location.hostname === 'localhost') && !!crypto.subtle; } catch (e) { return false; } };
const collegato = () => { const c = memoria.leggi(CHIAVE_DROPBOX); return syncPossibile() && !!c && !!c.rinnovo; };
const firma = () => TAVOLE.map(t => { const v = Object.values(D[t]); return v.length + ':' + v.reduce((m, x) => Math.max(m, x.t), 0); }).join();

function riassuntoSync() {
  if (!DROPBOX.chiave) return 'Not set up yet';
  if (!syncPossibile()) return 'Not available here';
  if (sync.fase === 'errore') return 'Not synced';
  if (!collegato()) return 'Off';
  if (sync.fase === 'giro') return 'Syncing';
  if (sync.fase === 'rete') return 'Offline';
  const c = memoria.leggi(CHIAVE_DROPBOX);
  return c.ultimo ? 'Synced ' + (giorno(new Date(c.ultimo)) === giorno() ? 'at ' + ora(c.ultimo) : 'on ' + giorno(new Date(c.ultimo))) : 'On';
}
function statoSync(fase, errore = '') {
  sync = { fase, errore };
  segnaCiclo();
  if (percorso()[0] === 'impostazioni' && !document.querySelector('dialog[open]')) disegna();
}

// ---------- icona in barra ----------
// statoCiclo() -> [stato dell'icona, frase]: la stessa frase sta nell'etichetta dell'icona e nelle Impostazioni
function statoCiclo() {
  if (!collegato()) return sync.fase === 'errore' ? ['errore', sync.errore] : ['spenta', 'Dropbox is not connected: your answers stay on this device.'];
  if (sync.fase === 'giro') return ['giro', 'Syncing with Dropbox.'];
  if (sync.fase === 'rete') return ['rete', 'You are offline: changes wait here and leave when the network is back.'];
  if (sync.fase === 'errore') return ['errore', sync.errore];
  if (timerGiro) return ['attesa', 'New changes: they leave in a few seconds.'];
  return ['ok', riassuntoSync() + '.'];
}
function segnaCiclo() {
  const pulsante = document.getElementById('ciclo'), [stato, frase] = statoCiclo();
  pulsante.hidden = !syncPossibile() || !D;
  const vecchia = pulsante.firstElementChild;
  if (!vecchia || vecchia.dataset.ciclo !== stato) pulsante.replaceChildren(iconaCiclo(stato));
  pulsante.title = 'Sync: ' + frase;
  pulsante.setAttribute('aria-label', 'Sync: ' + frase);
}
// un tocco: collegata fa un giro e dice com'è andata, altrimenti porta dove ci si collega
function toccaCiclo() {
  if (collegato()) { chiediGiro(); return; }
  sezioniAperte.add('sync');
  if (percorso()[0] === 'impostazioni') disegna(); else location.hash = '#impostazioni';
  avviso('Dropbox is not connected');
  setTimeout(() => { const s = document.getElementById('sync'); if (s) s.scrollIntoView({ block: 'center' }); }, 60);
}
function chiediGiro() {
  giroChiesto = 'tocco';
  if (navigator.onLine !== false) avviso('Syncing with Dropbox');
  return giraSync();
}
// alla fine di un giro: chi lo ha chiesto lo sa sempre; all'apertura si dice solo se è andato bene o se c'è da fare qualcosa
function diEsito() {
  const chi = giroChiesto;
  giroChiesto = '';
  if (!chi) return;
  for (const a of document.querySelectorAll('.avviso:not(.con-azione)')) if (/^Syncing/.test(a.textContent)) a.remove();
  if (sync.fase === 'fermo') avviso('Synced with Dropbox');
  else if (sync.fase === 'rete') { if (chi === 'tocco') avviso('Offline: sync waits'); }
  else if (sync.fase === 'errore') avviso('Not synced: see Settings', { durata: 6 });
}

function sezioneSync() {
  return sezione('sync', 'Sync', riassuntoSync(),
    el('div.riga', {}, el('span.etichetta', { testo: 'Dropbox' }), info('sync'), el('span.cresce'),
      syncPossibile() && !collegato() && el('button.btn', { type: 'button', id: 'collega', testo: 'Connect', onclick: collega })),
    collegato() && el('div.azioni', {},
      el('button.btn', { type: 'button', id: 'sincronizza', testo: 'Sync now', onclick: chiediGiro }),
      el('button.btn', { type: 'button', id: 'scollega', testo: 'Disconnect', onclick: scollega })),
    sync.errore && el('p.errore', { role: 'status', testo: sync.errore }));
}

// ---------- rete ----------
async function manda(indirizzo, opzioni) {
  try {
    const r = await fetch(indirizzo, { method: 'POST', cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(SCADENZA), ...opzioni });
    return { stato: r.status, bene: r.ok, testo: await r.text(), esito: r.headers.get('Dropbox-API-Result'), attendi: (Number(r.headers.get('Retry-After')) || 0) * 1000 };
  } catch (e) { throw new Guasto('rete', 'Offline'); }
}
const oggetto = testo => { try { return JSON.parse(testo) || {}; } catch (e) { return {}; } };
function seTemporaneo(r) { if (r.stato === 429 || r.stato >= 500) throw new Guasto('attesa', 'Dropbox is not answering now. The app tries again soon.', r.attendi); }

// chiede() -> il token, dal codice di autorizzazione o dal rinnovo; lo salva con la sua scadenza
async function chiede(parametri) {
  const r = await manda(DROPBOX.api + '/oauth2/token', { body: new URLSearchParams({ client_id: DROPBOX.chiave, ...parametri }) });
  seTemporaneo(r);
  const j = oggetto(r.testo);
  if (!r.bene || !j.access_token) throw new Guasto('scaduto', SCADUTO);
  return { accesso: j.access_token, rinnovo: j.refresh_token || parametri.refresh_token, scade: Date.now() + (Number(j.expires_in) || 14400) * 1000 };
}
async function suiFile(azione, argomento, corpo, mia) {
  const vai = async rinnova => {
    let c = memoria.leggi(CHIAVE_DROPBOX);
    if (!c) throw new Guasto('annullato', '');
    if (rinnova || c.scade - 60000 < Date.now()) {
      const nuovo = await chiede({ grant_type: 'refresh_token', refresh_token: c.rinnovo });
      if (mia !== generazione) throw new Guasto('annullato', '');   // nel frattempo è stato scollegato
      c = { ...c, ...nuovo };
      memoria.scrivi(CHIAVE_DROPBOX, c);
    }
    // nell'intestazione solo caratteri ASCII: gli altri come \uXXXX
    const intestazioni = { Authorization: 'Bearer ' + c.accesso, 'Dropbox-API-Arg': JSON.stringify(argomento).replace(/[\u007f-\uffff]/g, x => '\\u' + x.charCodeAt(0).toString(16).padStart(4, '0')) };
    if (corpo !== undefined) intestazioni['Content-Type'] = 'application/octet-stream';
    return manda(DROPBOX.file + azione, { headers: intestazioni, body: corpo });
  };
  let r = await vai(false);
  if (r.stato === 401 && !/missing_scope/.test(r.testo)) r = await vai(true);
  if (mia !== generazione) throw new Guasto('annullato', '');
  seTemporaneo(r);
  if (/missing_scope/.test(r.testo)) throw new Guasto('errore', 'The Dropbox app lacks the permission to read and write files.');
  if (r.stato === 401) throw new Guasto('scaduto', SCADUTO);
  return r;
}

// ---------- un giro ----------
async function scambio(mia) {
  for (let tentativo = 0; tentativo < 4; tentativo++) {
    const giu = await suiFile('download', { path: DROPBOX.nome }, undefined, mia), manca = giu.stato === 409 && /not_found/.test(giu.testo);
    if (!giu.bene && !manca) throw new Guasto('errore', 'The file on Dropbox cannot be downloaded (' + giu.stato + ').');
    let remoti = datiNuovi();
    if (!manca) {
      try { remoti = apriPacchetto(giu.testo); }
      catch (e) { throw new Guasto('errore', 'The file on Dropbox was not changed. ' + e.message + '.'); }
      if (novitaUnione(D, remoti)) {
        D = unisciDati(D, remoti);
        salva();
        if (['', 'study', 'practice'].includes(percorso()[0])) disegna();   // durante un esercizio non si tocca nulla: i numeri si aggiornano uscendo
      }
    }
    const partita = firma();
    if (!manca && !novitaUnione(remoti, D)) { firmaInviata = partita; return; }   // il file ha già tutto
    const { imp, ...senzaPreferenze } = D, rev = oggetto(giu.esito).rev;
    const su = await suiFile('upload', { path: DROPBOX.nome, mode: rev ? { '.tag': 'update', update: rev } : manca ? 'add' : 'overwrite', autorename: false, mute: true, strict_conflict: true }, pacchetto(senzaPreferenze), mia);
    if (su.bene) { firmaInviata = partita; return; }
    if (/insufficient_space/.test(su.testo)) throw new Guasto('errore', 'There is no space left on Dropbox.');
    if (su.stato !== 409) throw new Guasto('errore', 'The file on Dropbox cannot be saved (' + su.stato + ').');
    // 409: un altro dispositivo ha appena scritto. Si riscarica e si riunisce.
  }
  throw new Guasto('attesa', 'Another device is writing on Dropbox. The app tries again soon.');
}
function programma(fra) { clearTimeout(timerGiro); timerGiro = setTimeout(giraSync, fra); segnaCiclo(); }
function giraSync() {
  if (!D || !collegato()) return Promise.resolve();
  if (giroInCorso) return giroInCorso;
  clearTimeout(timerGiro);
  timerGiro = null;
  if (navigator.onLine === false) { statoSync('rete'); diEsito(); return Promise.resolve(); }
  const mia = generazione;
  statoSync('giro');
  giroInCorso = scambio(mia).then(() => {
    attesaGuasto = 0;
    memoria.scrivi(CHIAVE_DROPBOX, { ...memoria.leggi(CHIAVE_DROPBOX), ultimo: Date.now() });
    statoSync('fermo');
    if (firma() !== firmaInviata) programma(ATTESA);   // cambiato qualcosa durante il giro
  }).catch(e => {
    if (mia !== generazione || e.tipo === 'annullato') return;
    if (e.tipo === 'scaduto') { dimentica(); statoSync('errore', e.message); return; }
    if (e.tipo === 'rete' || e.tipo === 'attesa') { attesaGuasto = Math.min(RIPROVA_MAX, attesaGuasto ? attesaGuasto * 2 : RIPROVA_MIN); programma(Math.max(attesaGuasto, e.attendi)); }
    if (e.tipo === 'rete') statoSync('rete'); else statoSync('errore', e.tipo ? e.message : 'The sync did not work. Try again.');
  }).finally(() => { if (mia === generazione || !collegato()) { giroInCorso = null; diEsito(); segnaCiclo(); } });
  return giroInCorso;
}
// la chiama salva() dopo ogni salvataggio: un giro parte solo se sono cambiati risposte, segni o letture, non le preferenze
function dopoSalvataggio() { if (!giroInCorso && !attesaGuasto && collegato() && firma() !== firmaInviata) programma(ATTESA); }

// ---------- collegamento ----------
const inBase64 = byte => btoa(String.fromCharCode(...new Uint8Array(byte))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const aCaso = quanti => inBase64(crypto.getRandomValues(new Uint8Array(quanti)));
async function collega() {
  if (navigator.onLine === false) { statoSync('errore', 'You are offline: connect to the network first.'); return; }
  const segreto = aCaso(48), stato = aCaso(24), ritorno = location.origin + location.pathname;
  if (!memoria.scrivi(CHIAVE_RITORNO, { segreto, stato, ritorno })) { statoSync('errore', 'This browser does not allow the app to store the connection.'); return; }
  const impronta = inBase64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(segreto)));
  location.assign(DROPBOX.accesso + '?' + new URLSearchParams({ client_id: DROPBOX.chiave, response_type: 'code', code_challenge: impronta, code_challenge_method: 'S256',
    token_access_type: 'offline', scope: 'files.content.read files.content.write', redirect_uri: ritorno, state: stato }));
}
// al ritorno da Dropbox l'indirizzo porta ?code=...&state=...: si toglie subito, poi si chiede il token
function ritornoDaDropbox() {
  const q = new URLSearchParams(location.search), attesa = memoria.leggi(CHIAVE_RITORNO);
  if (!q.has('state') || !(q.has('code') || q.has('error'))) return false;
  memoria.scrivi(CHIAVE_RITORNO, null);
  history.replaceState(history.state, '', location.pathname + '#impostazioni');
  sezioniAperte.add('sync');
  if (!attesa || attesa.stato !== q.get('state')) sync = { fase: 'errore', errore: 'The connection was not completed. Try again.' };
  else if (!q.has('code')) sync = { fase: 'errore', errore: 'Connection cancelled.' };
  else {
    const mia = ++generazione;
    sync = { fase: 'giro', errore: '' };
    chiede({ grant_type: 'authorization_code', code: q.get('code'), code_verifier: attesa.segreto, redirect_uri: attesa.ritorno }).then(c => {
      if (mia !== generazione) return;
      if (!c.rinnovo || !memoria.scrivi(CHIAVE_DROPBOX, c)) throw new Guasto('errore', '');
      avviso('Dropbox connected');
      giroChiesto = 'tocco';
      return giraSync();
    }).catch(() => { if (mia === generazione) { statoSync('errore', 'The connection did not work. Try again.'); avviso('Dropbox not connected', { durata: 6 }); } });
  }
  return true;
}
function dimentica() {
  generazione++;
  clearTimeout(timerGiro);
  timerGiro = null;
  giroInCorso = null; attesaGuasto = 0; firmaInviata = '';
  memoria.scrivi(CHIAVE_DROPBOX, null);
}
function scollega() {   // vale per questo dispositivo: le risposte restano qui e nel file su Dropbox
  const c = memoria.leggi(CHIAVE_DROPBOX);
  giroChiesto = '';
  dimentica();
  if (c) manda(DROPBOX.api + '/2/auth/token/revoke', { headers: { Authorization: 'Bearer ' + c.accesso } }).catch(() => {});
  statoSync('fermo');
  avviso('Dropbox disconnected');
}

// avviaSync(): prima del primo disegno, così al ritorno da Dropbox si apre subito Settings
function avviaSync() {
  if (!syncPossibile()) return;
  addEventListener('online', () => { attesaGuasto = 0; giraSync(); });
  addEventListener('offline', () => { if (collegato() && !giroInCorso) statoSync('rete'); });
  document.addEventListener('visibilitychange', () => {
    if (!D || !collegato()) return;
    if (document.visibilityState === 'hidden') { if (timerGiro && !attesaGuasto) giraSync(); }   // si esce dall'app: ciò che aspettava parte adesso
    else if (!attesaGuasto && Date.now() - (memoria.leggi(CHIAVE_DROPBOX).ultimo || 0) > FERMO_DA) giraSync();
  });
  const torna = ritornoDaDropbox();
  if (torna && sync.fase === 'errore') avviso('Dropbox not connected', { durata: 6 });
  if (!torna && collegato()) { giroChiesto = 'apertura'; setTimeout(giraSync, 0); }
}
