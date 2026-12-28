// Prove della sincronizzazione con un Dropbox finto: il browser è vero, le risposte dei tre indirizzi di Dropbox le dà la prova.
// Due contesti separati fanno da due dispositivi. La chiave è finta e vale solo qui (variabile ENG_DROPBOX, letta dalla build).
process.env.ENG_DROPBOX = 'chiavediprova1';
import assert from 'node:assert/strict';
const { giri, apri, finche, composta, INDIRIZZO, CHIAVE } = await import('./banco.mjs');

function dropboxFinto() {
  const d = { file: null, rev: 0, chiamate: [], guasto: null, codici: 0, token: new Set(), subito: null };
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'Dropbox-API-Result, Retry-After' };
  const rispondi = (r, status, corpo, altre = {}) => r.fulfill({ status, headers: { ...cors, ...altre }, contentType: 'application/json', body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
  d.monta = async contesto => {
    await contesto.route('https://www.dropbox.com/**', r => {
      const q = new URL(r.request().url()).searchParams;
      d.chiesto = Object.fromEntries(q);
      const esito = d.rifiuta ? 'error=access_denied' : 'code=codice' + (++d.codici);
      return r.fulfill({ status: 302, headers: { Location: q.get('redirect_uri') + '?' + esito + '&state=' + (d.statoFalso || q.get('state')) } });
    });
    await contesto.route(/https:\/\/(api|content)\.dropboxapi\.com\/.*/, async r => {
      const q = r.request(), via = new URL(q.url()).pathname, corpo = q.postData() || '';
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': '*' } });
      d.chiamate.push(via.split('/').pop());
      if (d.guasto) { const g = d.guasto; if (g === 'rete') return r.abort(); return rispondi(r, g, { error_summary: 'guasto' }); }
      if (via === '/oauth2/token') {
        const f = new URLSearchParams(corpo);
        assert.equal(f.get('client_id'), 'chiavediprova1');
        if (d.revocato) return rispondi(r, 400, { error: 'invalid_grant' });
        if (f.get('grant_type') === 'authorization_code') assert.ok(f.get('code_verifier').length >= 43);
        const t = 'token' + d.token.size; d.token.add(t);
        return rispondi(r, 200, { access_token: t, refresh_token: f.get('grant_type') === 'authorization_code' ? 'rinnovo' : undefined, expires_in: 14400 });
      }
      if (via.endsWith('/revoke')) return rispondi(r, 200, 'null');
      if (!d.token.has((q.headers().authorization || '').slice(7))) return rispondi(r, 401, { error_summary: 'expired_access_token/' });
      const arg = JSON.parse(q.headers()['dropbox-api-arg']);
      assert.equal(arg.path, '/eng-dati.json');
      if (via.endsWith('/download')) return d.file === null ? rispondi(r, 409, { error_summary: 'path/not_found/..' }) : rispondi(r, 200, d.file, { 'Dropbox-API-Result': JSON.stringify({ rev: 'r' + d.rev }) });
      if (d.subito) { const f = d.subito; d.subito = null; f(); }   // un altro dispositivo scrive fra lo scarico e il carico
      const giusta = d.file === null ? arg.mode === 'add' : arg.mode.update === 'r' + d.rev;
      if (!giusta) return rispondi(r, 409, { error_summary: 'path/conflict/file/..' });
      d.file = corpo; d.rev++;
      return rispondi(r, 200, { rev: 'r' + d.rev });
    });
  };
  return d;
}

giri('sincronizzazione', async ({ t, p, contesto, ascolta, immagine }) => {
  const d = dropboxFinto();
  await d.monta(contesto);
  const remoto = () => JSON.parse(d.file).dati;
  const stato = p => p.textContent('#sync > summary .sezione-riassunto');
  const collegaDa = async p => {
    await p.evaluate(() => { location.hash = '#impostazioni'; });
    await p.waitForSelector('#sync');
    if (!await p.$eval('#sync', s => s.open)) await p.click('#sync > summary');
    await p.click('#collega');
    await finche(p, () => /Synced at/.test((document.querySelector('#sync > summary') || {}).textContent));
  };
  const rispondi = (p, id, giusta, t) => p.evaluate(([id, giusta, t]) => { registra(D, id, giusta, {}); if (t) D.esiti[id].t = t; return salva(); }, [id, giusta, t]);

  const ciclo = p => p.evaluate(() => { const b = document.getElementById('ciclo'), r = b.getBoundingClientRect(), g = document.getElementById('ingranaggio').getBoundingClientRect(); return { stato: b.firstElementChild.dataset.ciclo, nome: b.getAttribute('aria-label'), visibile: r.width >= 44 && r.right <= innerWidth && (!g.width || r.right <= g.left + 1), destra: r.left > innerWidth / 2 }; });
  const detto = (p, testo) => finche(p, x => [...document.querySelectorAll('.avviso')].some(a => a.textContent.includes(x)), testo);

  await t.test('icona in barra: prima di collegare dice che manca Dropbox e porta alle Impostazioni', async () => {
    await apri(p);
    const c = await ciclo(p);
    assert.deepEqual([c.stato, c.visibile, c.destra], ['spenta', true, true]);
    assert.match(c.nome, /not connected/);
    await p.click('#ciclo');
    await detto(p, 'Dropbox is not connected');
    await p.waitForSelector('#collega');
  });

  await t.test('collegamento: PKCE senza segreto, indirizzo ripulito, primo file creato senza le preferenze', async () => {
    await apri(p);
    await rispondi(p, 'A20-2-1-1', true);
    await collegaDa(p);
    await detto(p, 'Synced with Dropbox');
    assert.equal((await ciclo(p)).stato, 'ok');
    assert.equal(d.chiesto.code_challenge_method, 'S256');
    assert.equal(d.chiesto.token_access_type, 'offline');
    assert.equal(d.chiesto.redirect_uri, INDIRIZZO);
    assert.equal(p.url(), INDIRIZZO + '#impostazioni');
    assert.equal(remoto().esiti['A20-2-1-1'].e, 1);
    assert.equal(remoto().imp, undefined);
    assert.equal(await p.evaluate(k => localStorage.getItem(k).includes('token'), CHIAVE), false, 'il collegamento non entra nei dati esportabili');
    await composta(p, 'Settings con Dropbox collegato');
    await immagine('eng-sync');
  });

  await t.test('icona in barra: un tocco fa un giro e lo dice; una modifica la mette in attesa; alla riapertura si allinea e lo dice', async () => {
    await p.evaluate(() => { location.hash = ''; for (const a of document.querySelectorAll('.avviso')) a.remove(); });
    const prima = d.chiamate.length;
    await p.click('#ciclo');
    await detto(p, 'Synced with Dropbox');
    assert.ok(d.chiamate.length > prima);
    await rispondi(p, 'A20-2-1-1', true);
    assert.equal((await ciclo(p)).stato, 'attesa');
    await finche(p, () => document.querySelector('#ciclo svg').dataset.ciclo === 'ok', null, 12000);
    await immagine('eng-ciclo');
    await p.reload();
    await detto(p, 'Synced with Dropbox');
    await p.evaluate(() => { location.hash = '#impostazioni'; });
    await p.waitForSelector('#sync');
    if (!await p.$eval('#sync', s => s.open)) await p.click('#sync > summary');
  });

  const altro = await p.context().browser().newContext({ viewport: p.viewportSize() });
  await d.monta(altro);
  const q = ascolta(await altro.newPage());

  await t.test('secondo dispositivo: le risposte si uniscono, vale la più recente, le preferenze restano di ognuno', async () => {
    await apri(q);
    await q.evaluate(() => imposta('tema', 'scuro'));
    await rispondi(q, 'A20-2-1-1', false, 1000);   // più vecchia: perde
    await rispondi(q, 'A20-2-1-2', false);
    await collegaDa(q);
    assert.deepEqual(await q.evaluate(() => [D.esiti['A20-2-1-1'].e, D.esiti['A20-2-1-2'].e, D.imp.tema]), [1, 0, 'scuro']);
    await p.click('#sincronizza');
    await finche(p, () => D.esiti['A20-2-1-2'] && !giroInCorso);
    assert.notEqual(await p.evaluate(() => D.imp.tema), 'scuro');
  });

  await t.test('una modifica parte da sola; se un altro dispositivo scrive nel mezzo si riunisce senza perdere nulla', async () => {
    d.subito = () => { const f = JSON.parse(d.file); f.dati.esiti['A20-2-1-9'] = { e: 1, n: 1, t: Date.now() }; d.file = JSON.stringify(f); d.rev++; };
    await rispondi(p, 'A20-2-1-3', true);
    await finche(p, () => D.esiti['A20-2-1-9'] && !giroInCorso, null, 12000);
    assert.deepEqual(['A20-2-1-1', 'A20-2-1-2', 'A20-2-1-3', 'A20-2-1-9'].filter(i => !remoto().esiti[i]), []);
    const prima = d.chiamate.length;
    await p.evaluate(() => imposta('avvio', 'no'));   // una preferenza non fa partire un giro
    assert.equal(await p.evaluate(() => timerGiro === null || firma() === firmaInviata), true);
    await p.click('#sincronizza');
    await finche(p, () => !giroInCorso);
    assert.deepEqual(d.chiamate.slice(prima), ['download'], 'niente da mandare: si scarica soltanto');
  });

  await t.test('token scaduto: si rinnova; file illeggibile: non si tocca; guasti e rete assente: si riprova', async () => {
    d.token.clear(); d.token.add('altro');
    await p.click('#sincronizza');
    await finche(p, () => !giroInCorso && sync.fase === 'fermo');
    assert.ok(d.chiamate.includes('token'));
    const buono = d.file;
    d.file = '{"rotto';
    await p.click('#sincronizza');
    await p.waitForSelector('#sync .errore');
    assert.equal(d.file, '{"rotto');
    assert.match(await p.textContent('#sync .errore'), /was not changed/);
    assert.equal((await ciclo(p)).stato, 'errore');
    await detto(p, 'Not synced');
    await composta(p, 'Settings con errore di sincronizzazione');
    d.file = buono;
    d.guasto = 503;
    await p.click('#sincronizza');
    await finche(p, () => /tries again soon/.test((document.querySelector('#sync .errore') || {}).textContent) && timerGiro);
    d.guasto = null;
    await p.click('#sincronizza');
    await finche(p, () => sync.fase === 'fermo');
    await contesto.setOffline(true);
    await finche(p, () => sync.fase === 'rete');
    assert.equal(await stato(p), 'Offline');
    assert.equal((await ciclo(p)).stato, 'rete');
    await contesto.setOffline(false);
    await finche(p, () => sync.fase === 'fermo');
  });

  await t.test('accesso revocato: lo dice e resta scollegata; le risposte non si perdono', async () => {
    d.token.clear(); d.token.add('altro'); d.revocato = true;
    await p.click('#sincronizza');
    await p.waitForSelector('#collega');
    assert.match(await p.textContent('#sync .errore'), /Connect again/);
    assert.equal(await p.evaluate(() => Object.keys(D.esiti).length), 4);
    d.revocato = false;
  });

  await t.test('rifiuto, risposta con un altro stato, scollega', async () => {
    d.rifiuta = true;
    await p.click('#collega');
    await finche(p, () => /cancelled/.test((document.querySelector('#sync .errore') || {}).textContent));
    d.rifiuta = false; d.statoFalso = 'altro';
    await p.click('#collega');
    await finche(p, () => /not completed/.test((document.querySelector('#sync .errore') || {}).textContent));
    d.statoFalso = null;
    await collegaDa(p);
    await p.click('#scollega');
    await p.waitForSelector('#collega');
    assert.equal(await stato(p), 'Off');
    assert.ok(d.file, 'il file su Dropbox resta');
  });
  await altro.close();
}, /^Failed to load resource: the server responded with a status of (400|401|409|503)|ERR_FAILED|ERR_INTERNET_DISCONNECTED/);
