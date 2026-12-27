// Prove a schermo delle schermate di eng, identità "Linea": Today e scelta della lezione, numerazione 1-17, marchio, Study con le regole
// sulla linea, Decide dai dati, Try che segna la regola letta, Words, Practice, sessioni con striscia e fine, feedback con indizio, perché,
// percorso e rimando alla regola, ripasso misto, esercizi interi, dati salvati dalla versione 0.3. Stesse misure e temi della dotazione.
import assert from 'node:assert/strict';
import { giri, apri, finche, composta, CHIAVE, NOME } from './banco.mjs';

giri('schermate di eng', async ({ t, p, largo, immagine }) => {
  const stretto = largo < 700;   // telefono: anche un esercizio intero va una frase alla volta
  const aLato = largo >= 900;    // sezioni a sinistra, prova accanto alla regola
  const a = async (percorso, selettore) => { await p.evaluate(h => { location.hash = h; }, percorso); await p.waitForSelector(selettore); };
  const salvati = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), CHIAVE);
  const testo = selettore => p.$eval(selettore, n => n.textContent);
  // La prova "composta" vuole ogni elemento dentro lo schermo: gli schemi larghi e le tabelle senza esempi della teoria scorrono di lato nel loro
  // riquadro (deroga scritta nel README), quindi su Study si misura con la sintesi chiusa; larghezza, disegni e tabelle hanno la loro prova, per ogni lezione.
  const compostaStudio = async dove => { await p.evaluate(() => { LEZIONI.forEach(l => sintesiChiuse.add(l.id)); disegna(); }); await composta(p, dove); await p.evaluate(() => { sintesiChiuse.clear(); disegna(); }); };
  // una sessione fatta apposta, per guardare una frase precisa
  const sessioneCon = ids => p.evaluate(ids => { sessione = { tipo: 'ten', ids, lezione: indiceFrasi().get(ids[0]).lezione.id }; pulisci(ids.map(id => indiceFrasi().get(id))); posizioni.sessione = 0; location.hash = '#session/ten'; disegna(); }, ids);

  await t.test('Today: il piano sulla linea, un solo pulsante principale, le due linee; il marchio al posto del nome', async () => {
    await apri(p);
    await p.waitForSelector('#continua');
    assert.deepEqual(await p.$$eval('#sezioni a', v => v.map(x => [x.textContent, x.getAttribute('aria-current')])), [['Today', 'page'], ['Study', null], ['Practice', null]]);
    assert.deepEqual(await p.$$eval('.passo .nome', v => v.map(x => x.textContent)), ['Read', 'Practise', 'Review']);
    assert.equal(await p.$$eval('#vista .btn.principale', v => v.length), 1, 'un solo pulsante principale');
    assert.equal(await testo('#continua'), 'Continue: read Past simple');
    assert.match(await testo('#ripassa'), /Nothing to review yet/);
    assert.equal(await p.$eval('#ripassa', n => n.tagName), 'DIV', 'senza frasi da rivedere il ripasso non si apre');
    assert.deepEqual(await p.$$eval('.linea-testa h2', v => v.map(x => x.textContent)), ['Grammar', 'Exam']);
    assert.match(await testo('.una-linea:last-child'), /Its stops arrive with the exam material/);
    // il marchio: nella testata sul telefono, accanto alle sezioni su schermo largo; disegnato, con il nome per chi ascolta
    const marchio = await p.evaluate(() => [...document.querySelectorAll('.testata .marchio, #sezioni .marchio')].filter(m => m.checkVisibility()).map(m => {
      const r = m.getBoundingClientRect(), s = m.querySelector('svg');
      return { dove: m.closest('#sezioni') ? 'sezioni' : 'testata', nome: m.getAttribute('aria-label'), ruolo: m.getAttribute('role'), alto: r.height >= 28, largo: r.width >= 44, fascia: getComputedStyle(s.querySelector('.fascia')).fill, tratto: getComputedStyle(s.querySelector('.tratto')).stroke, testo: getComputedStyle(document.body).color };
    }));
    assert.equal(marchio.length, 1, 'un marchio solo a vista');
    assert.deepEqual([marchio[0].dove, marchio[0].nome, marchio[0].ruolo, marchio[0].alto, marchio[0].largo], [aLato ? 'sezioni' : 'testata', NOME, 'img', true, true]);
    assert.equal(marchio[0].tratto, marchio[0].testo, 'il tratto ha il colore del testo, quindi segue il tema');
    assert.equal(marchio[0].fascia, await p.evaluate(() => { const s = document.createElement('span'); s.className = 's'; document.body.append(s); const c = getComputedStyle(s).boxShadow.match(/rgb\([^)]+\)/)[0]; s.remove(); return c; }), 'la fascia è l\'evidenziatore dell\'articolo');
    await composta(p, 'Today');
    await immagine('eng-today');
  });

  await t.test('lezioni numerate da 1 a 17, tutte apribili; toccare una fermata cambia la lezione di oggi', async () => {
    const fermate = await p.$$eval('.tratta .stop', v => v.map(x => [x.id, x.textContent, x.getAttribute('aria-label'), x.getAttribute('aria-pressed'), x.disabled]));
    assert.equal(fermate.length, 17);
    assert.deepEqual(fermate.map(f => f[1]), Array.from({ length: 17 }, (x, i) => String(i + 1)));
    assert.deepEqual([fermate[0], fermate[8], fermate[14], fermate[16]], [['fermata-A01', '1', '1 Past Tenses', 'true', false], ['fermata-A09-10', '9', '9 Reported Speech and Reporting Verbs', 'false', false],
      ['fermata-A17', '15', '15 Articles', 'false', false], ['fermata-A20', '17', '17 Connectors', 'false', false]]);
    assert.ok(fermate.every(f => f[4] === false), 'nessuna fermata chiusa');
    assert.match(await testo('.capo .mono'), /lesson 1 of 17/);
    // i codici interni non si vedono
    assert.equal(/\bA\d\d\b/.test(await p.$eval('#vista', n => n.innerText)), false, 'nessun codice interno a vista');
    await p.click('#fermata-A17');
    await finche(p, () => document.getElementById('fermata-A17').getAttribute('aria-pressed') === 'true');
    assert.match(await testo('.capo .mono'), /lesson 15 of 17/);
    assert.match(await testo('#lezione-di-oggi'), /^15Articles0 \/ \d+ rules read, 0 \/ 248 sentences right$/);
    assert.match(await testo('#passo-pratica'), /10 sentences on Articles, new ones first/);
    assert.equal((await salvati()).imp.lezione, 'A17', 'la scelta resta: il codice interno è lo stesso della versione 0.3');
    assert.equal(await testo('#continua'), 'Continue: read 2.1.1');
    await composta(p, 'Today, lezione 15');
    // il pulsante porta alla prima regola non letta, e la apre
    await p.click('#continua');
    await finche(p, () => location.hash === '#study/A17/A17-a-meaning' && document.querySelector('[id="A17-a-meaning"] .piena'));
    await finche(p, () => { const r = document.getElementById('A17-a-meaning').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; });
    assert.deepEqual(await p.$$eval('#sezioni a', v => v.map(x => x.getAttribute('aria-current'))), [null, 'page', null]);
    // Study e Practice senza codice: la lezione di oggi
    await a('practice', '#dieci');
    assert.equal(await testo('.capo-lezione .grande'), 'Articles');
    assert.match(await testo('.capo-lezione .mono'), /lesson 15 of 17/);
    assert.deepEqual(await p.$$eval('#scelta-lezione option', v => [v.length, v[0].textContent, v[14].textContent, v[14].value, v[14].selected]), [17, '1 Past Tenses', '15 Articles', 'A17', true]);
  });

  await t.test('Study: sintesi in testa, regole sulla linea raggruppate come la teoria, forma ricca dove la sintesi rimanda alle sezioni', async () => {
    await a('study/A17', '.regola');
    assert.equal(await testo('#titolo'), 'Study');
    assert.equal(await testo('.capo-lezione .grande'), 'Articles');
    assert.deepEqual(await p.$$eval('.legenda > span > span', v => v.map(x => [x.textContent, x.className])), [['a / an / the / \u00d8', 's'], ['noun or clue', 'a'], ['verb', 'v'], ['key word', 'kw']]);
    assert.ok(await p.$('#sintesi .teoria figure svg'), 'lo schema della sintesi');
    assert.equal(await p.$('#sintesi a.ref'), null, 'le righe con il rimando sono diventate le regole');
    assert.match(await testo('#sintesi'), /Key points/);
    const s = await p.evaluate(() => {
      const l = lezioneDi('A17'), parti = l.parti.filter(x => x.gruppi.length);
      return { regole: document.querySelectorAll('.regola').length, sezioni: sezioniDi(l).length, gruppi: [...document.querySelectorAll('.gruppo > h2')].map(h => h.textContent), attesi: parti.flatMap(x => x.gruppi.map(g => g.titolo)),
        parti: [...document.querySelectorAll('h2.parte')].map(h => h.textContent), nomiParti: parti.map(x => x.titolo), ordine: [...document.querySelectorAll('.regola')].map(r => r.id).join() === sezioniDi(l).map(x => x.id).join() };
    });
    assert.deepEqual([s.regole, s.gruppi, s.parti, s.ordine], [s.sezioni, s.attesi, s.nomiParti, true], 'ogni sezione è una regola, nei gruppi e nelle parti della teoria, "In depth" e "Words and sounds" in coda');
    assert.deepEqual(s.parti.slice(1), ['In depth: advanced uses', 'Words and sounds']);
    // forma ricca: domanda, numero, nome, formula, esempi
    const ricca = await p.$eval('[id="A17-a-meaning"]', r => [r.querySelector('.domanda-k').textContent, r.querySelector('h3').textContent, r.querySelector('.f').textContent.replace(/\s+/g, ' '), r.querySelectorAll('.corpo > .en').length, !!r.querySelector('.en .s')]);
    assert.deepEqual(ricca, ['One, any one?', '2.1.1a / an', 'a / an + singular countable noun', 1, true]);
    // forma sobria: numero e titolo (qui il titolo del gruppo), niente formula
    assert.deepEqual(await p.$eval('[id="A17-vocabulary"]', r => [r.querySelector('h3').textContent, !!r.querySelector('.f'), r.querySelector('[id^="piena-"]').textContent]), ['4.1Vocabulary', false, 'Show']);
    // la regola completa si apre e si chiude
    await p.click('[id="piena-A17-a-an-sound"]');
    assert.ok(await p.$('[id="A17-a-an-sound"] .piena.teoria'));
    assert.deepEqual(await p.$eval('[id="piena-A17-a-an-sound"]', b => [b.textContent, b.getAttribute('aria-expanded')]), ['Close the full rule', 'true']);
    await compostaStudio('Study, lezione con albero');
    await immagine('eng-study');
    await p.click('[id="piena-A17-a-an-sound"]');
    assert.equal(await p.$('[id="A17-a-an-sound"] .piena'), null);
    // la sintesi si chiude
    await p.click('#apri-sintesi');
    assert.equal(await p.$('#sintesi .teoria'), null);
    await p.click('#apri-sintesi');
    // una lezione senza rimandi nella sintesi: forma sobria con la prima frase, sintesi intera
    await p.selectOption('#scelta-lezione', 'A20');
    await finche(p, () => location.hash === '#study/A20' && document.querySelector('.capo-lezione .grande').textContent === 'Connectors');
    assert.ok(await p.$('#sintesi .teoria .uses.ov'));
    assert.equal(await p.$('.regola .domanda-k'), null);
    assert.ok((await p.$$('.regola .anteprima')).length > 3);
    assert.equal(await p.$('#decide'), null, 'senza albero, niente Decide');
    assert.equal((await salvati()).imp.lezione, 'A20');
    await composta(p, 'Study, lezione senza albero');
  });

  await t.test('una regola senza frasi si segna letta a mano, toccando l\'anello', async () => {
    await a('study/A17', '.regola');
    const id = await p.evaluate(() => sezioniDi(lezioneDi('A17')).find(s => !frasiDiProva('A17', s.id).length).id);
    assert.equal(await p.$(`[id="try-${id}"]`), null);
    assert.deepEqual(await p.$eval(`[id="letta-${id}"]`, b => [b.getAttribute('aria-pressed'), b.querySelector('.anello').className]), ['false', 'anello']);
    await p.click(`[id="letta-${id}"]`);
    assert.deepEqual(await p.$eval(`[id="letta-${id}"]`, b => [b.getAttribute('aria-pressed'), b.querySelector('.anello').className]), ['true', 'anello pieno']);
    assert.equal((await salvati()).letti[id].s, 1);
    await p.click(`[id="letta-${id}"]`);
    assert.equal((await salvati()).letti[id].s, 0);
  });

  await t.test('Decide: guidato dai dati, domande da toccare fino all\'esito con il suo esempio; solo nelle lezioni che hanno un albero', async () => {
    await a('study/A17', '#decide');
    const albero = await p.evaluate(() => PROVE.A17.albero);
    assert.equal(await testo('#decide h2'), albero.titolo);
    assert.equal(await testo('#decide-esito'), albero.guida);
    assert.deepEqual(await p.$$eval('#decide .q', v => v.map(x => x.textContent)), [albero.domande[0].testo]);
    await p.click('#decide-0-no');
    assert.deepEqual(await p.$$eval('#decide .q', v => v.map(x => x.textContent)), albero.domande.map(q => q.testo));
    assert.equal(await p.getAttribute('#decide-0-no', 'aria-pressed'), 'true');
    await p.click('#decide-1-yes');
    assert.equal(await testo('#decide .raggiunto .esito'), 'a / an');
    assert.equal(await testo('#decide-esito .mono'), 'Example for a / an');
    assert.equal(await p.$eval('#decide-esito .en', n => n.innerHTML), albero.domande[1].yes.esempio);
    await compostaStudio('Decide con esito');
    await immagine('eng-decide');
    // cambiare una risposta data riparte da lì
    await p.click('#decide-0-yes');
    assert.deepEqual([await p.$$eval('#decide .q', v => v.length), await testo('#decide .raggiunto .esito')], [1, 'the']);
    await p.click('#decide-da-capo');
    assert.deepEqual([await p.$$eval('#decide .q', v => v.length), await p.$('#decide .raggiunto'), await p.$('#decide-da-capo')], [1, null, null]);
    // un albero che si biforca davvero (Conditionals): i due rami portano a domande diverse
    await a('study/A07', '#decide');
    await p.click('#decide-0-yes');
    const reale = await p.$$eval('#decide .q', v => v[1].textContent);
    await p.click('#decide-0-no');
    assert.notEqual(await p.$$eval('#decide .q', v => v[1].textContent), reale);
    await p.click('#decide-1-yes');
    assert.equal(await testo('#decide .raggiunto .esito'), 'Third');
    // ogni lezione mostra Decide se e solo se i suoi dati hanno un albero
    for (const [codice, conAlbero] of await p.evaluate(() => LEZIONI.map(l => [l.id, !!(PROVE[l.id] && PROVE[l.id].albero)]))) {
      await a('study/' + codice, '.regola');
      await finche(p, c => document.getElementById('scelta-lezione').value === c, codice);
      assert.equal(!!(await p.$('#decide')), conAlbero, codice);
    }
  });

  await t.test('Try: le frasi semplici di una regola, accanto alla regola su schermo largo; completarle segna la regola come letta', async () => {
    await p.evaluate(k => { D.letti = {}; D.esiti = {}; salva(); }, CHIAVE);
    await a('study/A17', '.regola');
    assert.equal(await testo('[id="try-A17-a-meaning"]'), 'Try 2 sentences');
    assert.equal(await testo('[id="try-A17-a-jobs"]'), 'Try 1 sentence');
    if (aLato) assert.match(await testo('.lato #prova'), /Choose Try on a rule/);
    else assert.equal(await p.$('#prova'), null);
    await p.click('[id="try-A17-a-meaning"]');
    await p.waitForSelector('#prova .frase');
    assert.equal(await p.$eval('#prova', n => !!n.closest('.lato')), aLato, 'da 900 px la prova sta accanto alla regola, sotto la regola sul telefono');
    assert.equal(await p.$eval('#prova', n => !!n.closest('[id="A17-a-meaning"]')), !aLato);
    assert.equal(await testo('#prova > .mono'), 'Try now: 2.1.1 a / an');
    assert.deepEqual(await p.$$eval('#prova .frase', v => v.map(x => x.id)), ['f-A17-7-1-1', 'f-A17-6-1-8']);
    assert.deepEqual(await p.$$eval('[id="f-A17-7-1-1"] .tasto', v => v.map(x => x.textContent)), ['a', 'an', 'the', '\u00d8'], 'insieme chiuso: tasti');
    await compostaStudio('Try');
    await immagine('eng-try');
    await p.click('[id="tasto-A17-7-1-1-0"]');
    assert.equal(await p.inputValue('[id="r-A17-7-1-1-0"]'), 'a');
    await p.click('[id="check-A17-7-1-1"]');
    await p.waitForSelector('[id="f-A17-7-1-1"] .verdetto.ok');
    assert.equal(await testo('[id="f-A17-7-1-1"] .indizio'), 'idea', 'l\'indizio segnato nella frase');
    assert.equal(await p.$('[id="f-A17-7-1-1"] .alla-regola'), null, 'dentro Try il rimando non serve: la regola è lì');
    assert.deepEqual([(await salvati()).letti['A17-a-meaning'], await p.$eval('[id="letta-A17-a-meaning"] .anello', n => n.className)], [undefined, 'anello mezzo'], 'una frase su due: non ancora letta');
    await p.fill('[id="r-A17-6-1-8-0"]', 'the');
    await p.press('[id="r-A17-6-1-8-0"]', 'Enter');
    await p.waitForSelector('[id="f-A17-6-1-8"] .verdetto.no');
    const dopo = await salvati();
    assert.deepEqual([dopo.letti['A17-a-meaning'].s, dopo.esiti['A17-7-1-1'].e, dopo.esiti['A17-6-1-8'].e], [1, 1, 0], 'completate le frasi, la regola è letta; gli esiti contano come gli altri');
    assert.deepEqual(await p.$eval('[id="letta-A17-a-meaning"]', b => [b.getAttribute('aria-pressed'), b.querySelector('.anello').className]), ['true', 'anello pieno']);
    await compostaStudio('Try completata');
    // la prossima regola con frasi, poi si chiude
    assert.equal(await testo('#prova-dopo'), 'Next rule: 2.1.2');
    await p.click('#prova-dopo');
    await finche(p, () => document.querySelector('#prova > .mono').textContent.startsWith('Try now: 2.1.2'));
    assert.equal(await p.$$eval('#prova .verdetto', v => v.length), 0);
    await p.click('[id^="key-"]');   // anche chiedere la chiave completa la frase
    await p.click('[id^="key-"]');
    assert.equal((await salvati()).letti['A17-a-an-sound'].s, 1);
    await p.click('#chiudi-prova');
    assert.equal(await p.$('#prova .frase'), null);
    // Today conta le regole lette
    await a('', '#continua');
    assert.match(await testo('#passo-leggi'), /2 \/ \d+$/);
    assert.equal(await testo('#continua'), 'Continue: read 2.1.3');
  });

  await t.test('Study: ogni lezione si apre senza scorrere di lato, con tutte le regole aperte; sul telefono le tabelle con gli esempi sono a colonna unica', async () => {
    const codici = await p.evaluate(() => LEZIONI.map(l => l.id));
    assert.equal(codici.length, 17);
    for (const codice of codici) {
      await a('study/' + codice, '.regola');
      await finche(p, c => document.getElementById('scelta-lezione').value === c, codice);
      const stato = await p.evaluate(c => {
        const sezioni = sezioniDi(lezioneDi(c));
        sezioni.forEach(s => pieneAperte.add(s.id)); disegna();
        return new Promise(ok => setTimeout(() => { const fuori = { aperte: document.querySelectorAll('.regola .piena').length, sezioni: sezioni.length, largo: document.documentElement.scrollWidth - document.documentElement.clientWidth, senzaDisegno: [...document.querySelectorAll('.teoria svg, .regola svg')].filter(s => !s.getBoundingClientRect().height).length,
          stretta: [...document.querySelectorAll('table.impila')].filter(t => t.scrollWidth > t.parentElement.clientWidth + 1).length, celle: [...document.querySelectorAll('table.impila td')].map(c => getComputedStyle(c).display).filter((d, i, v) => v.indexOf(d) === i).join(),
          // nei disegni nessun colore resta senza valore: un nome sconosciuto darebbe nero pieno su tutto
          neri: [...document.querySelectorAll('.teoria svg [fill^="var("], .teoria svg [stroke^="var("]')].filter(n => ['fill', 'stroke'].some(k => (n.getAttribute(k) || '').startsWith('var(') && !getComputedStyle(n)[k].startsWith('rgb'))).length };
          sezioni.forEach(s => pieneAperte.delete(s.id)); ok(fuori); }, 60));
      }, codice);
      assert.equal(stato.aperte, stato.sezioni, codice + ': tutte le regole aperte');
      assert.ok(stato.largo <= 0, codice + ' scorre di lato di ' + stato.largo);
      assert.equal(stato.senzaDisegno, 0, codice + ': disegni vuoti');
      assert.equal(stato.neri, 0, codice + ': colori dei disegni senza valore');
      if (largo < 640) { assert.equal(stato.stretta, 0, codice + ': tabella con esempi più larga dello schermo'); assert.ok(['block', 'none,block', 'block,none', ''].includes(stato.celle), codice + ' ' + stato.celle); }
      else assert.ok(!stato.celle.includes('block'), codice);
    }
  });

  await t.test('Study: un rimando interno porta alla regola e la apre', async () => {
    await a('study/A16', '.regola');
    await a('study/A16/A16-time-at', '[id="A16-time-at"] .piena');
    await finche(p, () => { const r = document.getElementById('A16-time-at').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; });
  });

  await t.test('una lezione senza i dati di Try e Decide si apre lo stesso: regole, lettura a mano, esercizi', async () => {
    const tolti = await p.evaluate(() => { const d = PROVE.A17; delete PROVE.A17; agganci = null; return !!d; });
    assert.ok(tolti);
    await a('study/A17', '.regola');
    assert.deepEqual([await p.$('#decide'), await p.$('[id^="try-"]'), await p.$$eval('.regola', v => v.length > 30)], [null, null, true]);
    await compostaStudio('Study senza dati di Try');
    await sessioneCon(['A17-7-1-1']);
    await p.waitForSelector('.frase');
    await p.fill('[id="r-A17-7-1-1-0"]', 'a');
    await p.click('#controlla');
    await p.waitForSelector('.verdetto.ok');
    assert.deepEqual([await p.$('.alla-regola'), await p.$('.via'), await p.$('.indizio')], [null, null, null]);
    await p.reload({ waitUntil: 'domcontentloaded' });   // i dati tornano com'erano
    await finche(p, () => typeof PROVE !== 'undefined' && PROVE.A17 && document.querySelector('#vista > *'));
  });

  await t.test('Words: vocaboli, pronunce e verbi di tutte le lezioni, con ricerca e filtro; le lezioni hanno il numero', async () => {
    await a('study/A01', '#apri-parole');
    await p.click('#apri-parole');
    await p.waitForSelector('.parola');
    assert.equal(await testo('#titolo'), 'Words');
    await composta(p, 'Words');
    await immagine('eng-words');
    await p.fill('#cerca', 'hail');
    assert.equal(await p.$$eval('.parola', v => v.length), 1);
    await p.fill('#cerca', 'maths');
    assert.deepEqual(await p.$$eval('.parola .lezioni a', v => v.map(x => [x.textContent, x.getAttribute('href'), x.getAttribute('aria-label')])), [['2', '#study/A02', 'Open lesson 2 Present Tenses'], ['11', '#study/A12', 'Open lesson 11 Defining and Non-defining Relative Clauses']]);
    await p.fill('#cerca', '');
    assert.equal(await p.$eval('#lezione-parole', s => s.options[12].textContent), '12 Big Fat Review');
    await p.selectOption('#lezione-parole', 'A15');
    await finche(p, () => document.querySelectorAll('.parola').length === 4);
    await composta(p, 'Words, una lezione');
    await p.selectOption('#lezione-parole', '');
    await p.click('#parole-verbs');
    await p.waitForSelector('.verbo');
    await composta(p, 'Words, verbi');
    await p.click('#parole-words');
  });

  await t.test('una parola nel testo apre la sua scheda: suoni britannico e americano, si chiude, porta a Words', async () => {
    await a('ex/A12-1-1', '.frase');
    const con = await p.evaluate(() => [...indiceFrasi().values()].filter(v => JSON.stringify([v.frase.fonte, v.frase.parti]).includes('data-w=\\"maths')).map(v => v.gruppo.id));
    assert.ok(con.length >= 2);
    await p.evaluate(id => { posizioni['g-' + id] = gruppoDi(id).gruppo.frasi.findIndex(f => JSON.stringify([f.fonte, f.parti]).includes('data-w=\\"maths')); location.hash = '#ex/' + id; }, con[0]);
    await p.waitForSelector('.termine[data-w="maths"]');
    await p.$eval('.termine[data-w="maths"]', n => n.scrollIntoView({ block: 'center' }));
    await p.click('.termine[data-w="maths"]');
    await p.waitForSelector('.scheda-parola');
    assert.deepEqual(await p.$$eval('.scheda-parola .suoni li', v => v.map(x => x.textContent)), ['British/m\u00e6\u03b8s/', 'American/m\u00e6\u03b8/']);
    const dentro = await p.$eval('.scheda-parola', n => { const r = n.getBoundingClientRect(); return r.top >= 56 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
    assert.ok(dentro, 'la scheda sta nello schermo');
    await composta(p, 'scheda di una parola');
    await immagine('eng-parola');
    await p.keyboard.press('Escape');
    assert.equal(await p.$('.scheda-parola'), null);
    assert.equal(await p.evaluate(() => document.activeElement.dataset.w), 'maths');
    await p.click('.termine[data-w="maths"]');
    await p.click('#in-words');
    await finche(p, () => location.hash === '#words' && document.querySelectorAll('.parola').length === 1);
    assert.equal(await p.inputValue('#cerca'), 'maths');
    await p.fill('#cerca', '');
    // ogni scheda, anche la più lunga, sta nello schermo: sopra o sotto la parola (nella teoria, con le regole aperte)
    await a('study/A11', '.regola');
    await p.evaluate(() => { sezioniDi(lezioneDi('A11')).forEach(s => pieneAperte.add(s.id)); disegna(); });
    const parole = await p.$$eval('.termine', v => [...new Set(v.filter(n => n.checkVisibility()).map(n => n.dataset.w))]);
    assert.ok(parole.length >= 5, 'parole toccabili nella teoria: ' + parole.length);
    for (const w of parole) {
      const s = await p.evaluate(async w => { const n = [...document.querySelectorAll(`.termine[data-w="${w}"]`)].find(n => n.checkVisibility()); n.scrollIntoView({ block: 'center' }); await new Promise(requestAnimationFrame); n.click(); const q = document.querySelector('.scheda-parola'), r = q && q.getBoundingClientRect(); chiudiInfo(); return r && [r.top, r.bottom, innerHeight]; }, w);
      assert.ok(s && s[0] >= 0 && s[1] <= s[2], w + ' ' + s);
    }
    await p.evaluate(() => { pieneAperte.clear(); });
  });

  await t.test('Practice: dieci frasi, ripasso, gli esercizi con i gruppi della scheda; la sessione mista sta in una riga e ogni filtro si apre da solo', async () => {
    await p.evaluate(() => { D.letti = {}; D.esiti = {}; D.segni = {}; salva(); });
    await a('practice/A20', '#pr-A20 a.voce');
    assert.equal(await testo('#titolo'), 'Practice');
    assert.deepEqual(await p.$$eval('.passo .nome', v => v.map(x => x.textContent)), ['10 sentences', 'Review']);
    assert.match(await testo('#dieci'), /From the whole lesson, new ones first0 \/ 97$/);
    assert.deepEqual(await p.$$eval('#pr-A20 a.voce .voce-titolo', v => v.map(x => x.textContent.slice(0, 3))), ['1.1', '1.2', '1.3', '2.1', '2.2']);
    assert.match(await testo('#pr-A20 a.voce'), /Rewrite, \d+ sentences0 \/ \d+$/);
    assert.equal(await p.$eval('#mista', d => d.open), false);
    await composta(p, 'Practice');
    await immagine('eng-practice');
    await p.click('#mista > summary');
    assert.deepEqual(await p.$$eval('#mista .sezione', v => v.map(d => d.open)), [false, false]);
    await p.click('#filtro-tipi > summary');
    await p.click('#tipo-rewrite');
    assert.match(await p.textContent('#mista > summary .sezione-riassunto'), /1 type/);
    await p.click('#filtro-lezioni > summary');
    assert.deepEqual(await p.$eval('#filtro-A05', b => [b.textContent, b.getAttribute('aria-label')]), ['5', '5 Passive Voice']);
    await p.click('#filtro-A05');
    assert.equal(await p.textContent('#filtro-lezioni > summary .sezione-riassunto'), '5');
    await composta(p, 'Practice con i filtri aperti');
    await immagine('eng-filtri');
    await p.click('#avvia-mista');
    await p.waitForSelector('.frase');
    assert.equal(await testo('#titolo'), 'Mixed session');
    assert.deepEqual(await p.evaluate(() => [sessione.ids.length, sessione.ids.every(id => id.startsWith('A05-') && indiceFrasi().get(id).frase.tipo === 'rewrite'), document.querySelectorAll('.frase').length]), [20, true, 1], 'solo ciò che si è scelto, una frase alla volta');
    assert.ok(await p.$('.frase textarea'));
    assert.ok(await p.$('.barra-linea'), 'oltre dodici frasi la striscia diventa una barra');
    await a('practice/A20', '#pr-A20 a.voce');
    await p.click('#tipo-tutti');
    await p.click('#filtro-tutti');
    await p.click('#mista > summary');
  });

  await t.test('dieci frasi: una alla volta a ogni larghezza, con la striscia; alla fine il conto, il ritorno a Today e il ripasso come proposta', async () => {
    await a('practice/A20', '#dieci');
    await p.click('#dieci');
    await p.waitForSelector('.frase');
    assert.equal(await testo('#titolo'), '10 sentences');
    assert.deepEqual(await p.evaluate(() => [sessione.ids.length, sessione.ids.every(id => id.startsWith('A20-')), document.querySelectorAll('.frase').length, document.querySelectorAll('.striscia-linea span').length, document.querySelectorAll('.striscia-linea .ora').length, document.getElementById('conto').textContent]), [10, true, 1, 10, 1, '1 / 10']);
    assert.equal(await p.$eval('#sezioni', n => getComputedStyle(n).display !== 'none'), aLato, 'sul telefono, in sessione, le sezioni lasciano il posto ai pulsanti');
    assert.equal(await p.$('.frase .num'), null);
    await composta(p, 'sessione, prima frase');
    for (let i = 0; i < 10; i++) {
      const id = await p.$eval('.frase', f => f.id.slice(2));
      if (i === 0) await p.evaluate(id => { const f = indiceFrasi().get(id).frase; f.chiavi.forEach((v, g) => { document.getElementById('r-' + id + '-' + g).value = v[0]; }); }, id);   // la prima giusta, le altre no
      else await p.$$eval('.frase input, .frase textarea', v => v.forEach(c => { c.value = 'zzz'; }));
      await p.click('#controlla');
      await p.waitForSelector('.verdetto');
      if (await p.$('.verdetto.vedi')) await p.click(`[id="torto-${id}"]`);
      await p.waitForSelector(i === 0 ? '.verdetto.ok' : '.verdetto.no');
      if (i === 1) { await composta(p, 'sessione, frase sbagliata'); await immagine('eng-sessione'); }
      assert.equal(await testo('#avanti'), i === 9 ? 'Finish' : 'Next sentence');
      await p.click('#avanti');
    }
    await p.waitForSelector('#finale');
    assert.equal(await testo('#finale'), '1 of 10 right');
    assert.deepEqual(await p.$$eval('.striscia-linea span', v => [v.filter(x => x.classList.contains('giusta')).length, v.filter(x => x.classList.contains('errata')).length, v.filter(x => x.classList.contains('ora')).length]), [1, 9, 0]);
    assert.match(await testo('#vista'), /The 9 sentences you missed wait in Review\. No deadline: open it when you like\./);
    assert.equal(await p.$$eval('#vista .btn.principale', v => v.length), 1);
    assert.deepEqual([await testo('#fine'), await p.getAttribute('#fine', 'href'), await testo('#ripassa-ora'), await testo('#altre-dieci')], ['Back to Today', '#', 'Review now', '10 more sentences']);
    await composta(p, 'fine sessione');
    await immagine('eng-fine');
    const esiti = Object.values((await salvati()).esiti).map(x => x.e);
    assert.deepEqual([esiti.length, esiti.filter(Boolean).length], [10, 1]);
    // altre dieci: prima quelle mai provate
    const prima = await p.evaluate(() => [...sessione.ids]);
    await p.click('#altre-dieci');
    await finche(p, () => document.querySelector('.frase') && document.getElementById('conto').textContent === '1 / 10');
    assert.deepEqual(await p.evaluate(v => sessione.ids.filter(id => v.includes(id)).length, prima), 0);
    await p.click('#indietro');
  });

  await t.test('feedback: indizio segnato nella frase, il perché, il percorso solo dove c\'è, il rimando alla regola', async () => {
    // frase della tabella delle regole, con percorso nell'albero
    await sessioneCon(['A17-7-1-1', 'A17-1-1-22', 'A20-1-2-1', 'A17-1-1-1']);
    await p.waitForSelector('[id="f-A17-7-1-1"]');
    assert.equal(await p.$('.indizio'), null, 'prima della risposta nessun indizio');
    await p.fill('[id="r-A17-7-1-1-0"]', 'the');
    await p.click('#controlla');
    await p.waitForSelector('.verdetto.no');
    assert.equal(await testo('.verdetto strong'), 'Not quite');
    assert.equal(await testo('.frase .indizio'), 'idea');
    assert.equal(await testo('.riga-chiave .chiave'), 'a');
    assert.equal(await testo('.perche'), 'Why' + await p.evaluate(() => indiceFrasi().get('A17-7-1-1').frase.perche));
    assert.deepEqual(await p.$$eval('.via .fermata', v => v.map(x => x.textContent)), ['Do we know which one?No', 'One countable thing?Yes', 'a / an']);
    assert.deepEqual(await p.$eval('.alla-regola', n => [n.textContent, n.getAttribute('href')]), ['2.1.1a / an', '#study/A17/A17-a-meaning']);
    await composta(p, 'feedback con percorso');
    await immagine('eng-feedback');
    // "Mark as right" corregge a mano; "To review" segna e toglie il segno
    await p.click('[id="ragione-A17-7-1-1"]');
    await p.waitForSelector('.verdetto.ok');
    assert.equal((await salvati()).esiti['A17-7-1-1'].e, 1);
    await p.click('[id="rev-A17-7-1-1"]');
    assert.deepEqual([await p.getAttribute('[id="rev-A17-7-1-1"]', 'aria-pressed'), (await salvati()).segni['A17-7-1-1'].s], ['true', 1]);
    await p.click('[id="rev-A17-7-1-1"]');
    assert.equal((await salvati()).segni['A17-7-1-1'].s, 0);
    // frase della tabella senza percorso: indizio e rimando, niente linea
    await p.click('#avanti');
    await p.waitForSelector('[id="f-A17-1-1-22"]');
    await p.click('[id="tasto-A17-1-1-22-1"]');
    await p.click('#controlla');
    await p.waitForSelector('.verdetto.ok');
    assert.deepEqual([await testo('.verdetto strong'), await testo('.frase .indizio'), await p.$('.via'), await p.$eval('.alla-regola', n => n.getAttribute('href'))], ['Right', 'egg', null, '#study/A17/A17-a-an-sound']);
    // frase agganciata solo dal suo esercizio: rimando senza indizio
    await p.click('#avanti');
    await p.waitForSelector('[id="f-A20-1-2-1"]');
    await p.click('#mostra-chiave');
    await p.waitForSelector('.verdetto.no');
    assert.deepEqual([await p.$('.indizio'), await p.$('.via'), await p.$eval('.alla-regola', n => n.getAttribute('href')), await p.$('[id="ragione-A20-1-2-1"]')], [null, null, '#study/A20/A20-rewrite', null]);
    // frase senza regola conosciuta: nessun rimando
    await p.click('#avanti');
    await p.waitForSelector('[id="f-A17-1-1-1"]');
    await p.click('#mostra-chiave');
    await p.waitForSelector('.verdetto.no');
    assert.equal(await p.$('.alla-regola'), null);
    // il rimando porta alla regola, aperta; Indietro riporta alla frase
    await p.evaluate(() => { posizioni.sessione = 0; disegna(); });
    await p.click('.alla-regola');
    await finche(p, () => location.hash === '#study/A17/A17-a-meaning' && document.querySelector('[id="A17-a-meaning"] .piena'));
    await p.click('#indietro');
    await finche(p, () => location.hash === '#session/ten' && document.querySelector('[id="f-A17-7-1-1"] .verdetto'));
  });

  await t.test('ripasso: una proposta senza scadenza; al massimo 8 da rivedere più qualche giusta in minoranza, mescolate senza dire quali', async () => {
    const semina = (sbagliate, giuste) => p.evaluate(([s, g]) => { D.esiti = {}; D.segni = {}; const f = gruppiDi(lezioneDi('A20')).flatMap(x => x.frasi.map(y => y.id)); f.slice(0, s).forEach(id => registra(D, id, false)); f.slice(s, s + g).forEach(id => registra(D, id, true)); salva(); disegna(); return [f.slice(0, s), f.slice(s, s + g)]; }, [sbagliate, giuste]);
    await a('', '#continua');
    const [sbagliate, giuste] = await semina(12, 6);
    assert.equal(await p.$eval('#ripassa', n => n.tagName), 'BUTTON');
    assert.equal(await testo('#ripassa'), 'Review8 of 12 sentences to review, mixed with 3 you got rightif you like');
    assert.equal(/tomorrow|due|deadline|overdue|late/i.test(await testo('#ripassa')), false, 'nessuna scadenza');
    await composta(p, 'Today con il ripasso');
    await p.click('#ripassa');
    await p.waitForSelector('.frase');
    assert.equal(await testo('#titolo'), 'Review');
    const ids = await p.evaluate(() => [...sessione.ids]);
    assert.deepEqual([ids.length, new Set(ids).size, ids.filter(id => sbagliate.includes(id)).length, ids.filter(id => giuste.includes(id)).length], [11, 11, 8, 3]);
    assert.equal(await p.$$eval('.striscia-linea span', v => v.length), 11);
    assert.equal(/right|wrong|missed/i.test(await testo('.passo-testa') + await p.$eval('.frase', f => f.className)), false, 'la frase non dice se era giusta o sbagliata');
    // una risposta giusta in ripasso toglie la frase da quelle da rivedere, e il suo segno
    const id = ids.find(x => sbagliate.includes(x));
    await p.evaluate(id => { segna(D, id, true); posizioni.sessione = sessione.ids.indexOf(id); disegna(); }, id);
    await p.evaluate(id => { const f = indiceFrasi().get(id).frase; f.chiavi.forEach((v, g) => { document.getElementById('r-' + id + '-' + g).value = v[0]; }); }, id);
    await p.click('#controlla');
    await p.waitForSelector('.verdetto.ok');
    const dopo = await salvati();
    assert.deepEqual([dopo.esiti[id].e, dopo.segni[id].s, await p.evaluate(id => daRivedere(D).includes(id), id)], [1, 0, false]);
    // le quote a schermo: poche da rivedere, poche giuste; e da Practice
    await semina(2, 9);
    await a('practice/A20', '#ripassa');
    assert.equal(await testo('#ripassa'), 'Review2 sentences to review, mixed with 1 you got rightif you like');
    assert.equal(await p.$$eval('.ramo [data-i="errori"]', v => v.length), 1);
    await composta(p, 'Practice con il ripasso');
    await p.click('#ripassa');
    await finche(p, () => location.hash === '#session/review' && sessione.ids.length === 3);
    await semina(5, 0);
    await a('', '#continua');
    assert.equal(await testo('#ripassa'), 'Review5 sentences to reviewif you like');
    await semina(0, 4);
    assert.match(await testo('#ripassa'), /Nothing to review yet/);
    await p.evaluate(() => apriSessione('review'));
    assert.equal(await p.evaluate(() => location.hash), '', 'senza frasi da rivedere il ripasso non parte');
    await p.evaluate(() => document.getElementById('avvisi').replaceChildren());
  });

  await t.test('un esercizio intero: sul telefono una frase alla volta, da 700 px tutto il gruppo, da 900 px l\'elenco a lato', async () => {
    await p.evaluate(() => { D.esiti = {}; D.segni = {}; salva(); controllate.clear(); for (const k of Object.keys(bozze)) delete bozze[k]; for (const k of Object.keys(posizioni)) delete posizioni[k]; });   // come ad app appena aperta
    await a('practice/A20', '#pr-A20 a.voce');
    await p.click('a[href="#ex/A20-2-1"]');
    await p.waitForSelector('.frase');
    assert.equal(await p.$$eval('.frase', v => v.length), stretto ? 1 : 23);
    assert.equal(await p.getAttribute('[id="r-A20-2-1-1-0"]', 'autocorrect'), 'off');
    assert.equal(await p.$('.tasto'), null, 'insieme aperto: si scrive');
    if (stretto) {
      assert.equal(await p.$eval('#sezioni', n => getComputedStyle(n).display), 'none');
      assert.ok(await p.$('.barra-linea'));
      assert.equal(await p.$eval('[id="parole-A20-2-1"]', d => d.open), false, 'sul telefono la lista di parole parte chiusa');
      await p.click('[id="parole-A20-2-1"] summary');
      await p.click('[id="parola-A20-2-1-1"]');   // Whereas, dalla lista di parole
      await p.click('[id="parole-A20-2-1"] summary');
      await p.click('#controlla');
      await p.waitForSelector('.verdetto.ok');
      await composta(p, 'frase giusta');
      await p.click('#avanti');
      await p.fill('[id="r-A20-2-1-2-0"]', 'because');
      await p.press('[id="r-A20-2-1-2-0"]', 'Enter');
      await p.waitForSelector('.verdetto.no');
      assert.equal(await p.textContent('.chiave'), 'As / Since');
      await composta(p, 'frase sbagliata');
    } else {
      assert.equal(await p.$$eval('.lato a.voce', v => v.length), aLato ? 5 : 0);
      assert.equal(await p.$$eval('.frase .num', v => v.length), 23);
      await p.fill('[id="r-A20-2-1-1-0"]', 'whereas');
      await p.fill('[id="r-A20-2-1-2-0"]', 'because');
      await p.click('#controlla-tutte');
      await p.waitForSelector('.verdetto.no');
      assert.equal(await p.$$eval('.verdetto', v => v.map(x => x.textContent).join()), 'Right,Not quiteMark as right');
      await composta(p, 'gruppo intero');
    }
    const esiti = (await salvati()).esiti;
    assert.deepEqual([esiti['A20-2-1-1'].e, esiti['A20-2-1-2'].e], [1, 0]);
    await immagine('eng-esercizio');
  });

  await t.test('riscrittura: diversa dalla chiave si confronta e decide chi studia', async () => {
    await a('ex/A20-1-1', 'textarea');
    await p.fill('[id="r-A20-1-1-1-0"]', 'On the contrary Pam enjoys literature');
    await p.click(stretto ? '#controlla' : '[id="check-A20-1-1-1"]');
    await p.waitForSelector('.verdetto.vedi');
    assert.ok(await p.$('.esito del') && await p.$('.esito ins'));
    await composta(p, 'confronto');
    await p.click('[id="torto-A20-1-1-1"]');
    await finche(p, () => document.querySelector('.verdetto.no'));
    assert.deepEqual(await p.evaluate(() => daRivedere(D)), ['A20-1-1-1', 'A20-2-1-2']);
    if (stretto) {   // sul telefono, finito l'esercizio: il conto, "Try again" e il ritorno a Practice
      await p.evaluate(() => { posizioni['g-A20-1-1'] = 999; disegna(); });
      await p.waitForSelector('#finale');
      assert.deepEqual([await testo('#fine'), await p.getAttribute('#fine', 'href'), await testo('#da-capo')], ['Back to Practice', '#practice/A20', 'Try again']);
      await composta(p, 'fine esercizio');
      await p.click('#da-capo');
      await p.waitForSelector('[id="r-A20-1-1-1-0"]:not([readonly])');
    }
  });

  await t.test('tipo short con le scelte scritte nella frase: tasti; due scelte insieme: si scrive', async () => {
    await a('ex/A17-1-2', '.frase');
    assert.deepEqual(await p.$$eval('[id="f-A17-1-2-1"] .tasto', v => v.map(x => x.textContent)), ['the', 'a', '\u00d8']);
    await p.click('[id="tasto-A17-1-2-1-2"]');
    assert.equal(await p.inputValue('[id="r-A17-1-2-1-0"]'), '\u00d8');
    await p.click(stretto ? '#controlla' : '[id="check-A17-1-2-1"]');
    await p.waitForSelector('[id="f-A17-1-2-1"] .verdetto.ok');
    await composta(p, 'tipo short con tasti');
    if (!stretto) assert.equal(await p.$('[id="f-A17-1-2-8"] .tasto'), null);
    // più spazi con articoli: il tasto riempie il primo vuoto, poi il successivo; un campo toccato riceve il tasto
    await sessioneCon(['A17-1-4-1']);
    await p.waitForSelector('[id="f-A17-1-4-1"] .tasto');
    await p.click('[id="tasto-A17-1-4-1-0"]');
    await p.click('[id="tasto-A17-1-4-1-2"]');
    assert.deepEqual(await p.$$eval('[id="f-A17-1-4-1"] input', v => v.map(c => c.value)), ['a', 'the', '']);
    await p.focus('[id="r-A17-1-4-1-0"]');
    await p.click('[id="tasto-A17-1-4-1-1"]');
    assert.deepEqual(await p.$$eval('[id="f-A17-1-4-1"] input', v => v.map(c => c.value)), ['an', 'the', '']);
    await composta(p, 'tasti con più spazi');
  });

  await t.test('ogni esercizio di ogni lezione si apre senza scorrere di lato', async () => {
    const gruppi = await p.evaluate(() => LEZIONI.flatMap(l => gruppiDi(l).map(g => g.id)));
    assert.ok(gruppi.length > 250);
    for (const id of gruppi) {
      const s = await p.evaluate(async id => { location.hash = '#ex/' + id; await new Promise(ok => setTimeout(ok, 0)); await new Promise(requestAnimationFrame);
        return { largo: document.documentElement.scrollWidth - document.documentElement.clientWidth, frasi: document.querySelectorAll('.frase').length, campi: document.querySelectorAll('.frase input, .frase textarea').length }; }, id);
      assert.ok(s.largo <= 0, id + ' scorre di lato di ' + s.largo);
      assert.ok(s.frasi >= 1 && s.campi >= s.frasi, id + ': frasi ' + s.frasi + ', campi ' + s.campi);
    }
  });

  await t.test('doppia chiave e "Mark as right"', async () => {
    await a('ex/A15-2-1', '.altra textarea');
    const id = await p.$eval('.frase', f => f.id.slice(2));
    await p.fill(`[id="r-${id}-0"]`, 'zzz');
    await p.press(`[id="r-${id}-0"]`, 'Enter');
    await p.waitForSelector('.verdetto.no');
    await composta(p, 'doppia chiave, sbagliata');
    await p.click(`[id="ragione-${id}"]`);
    await p.waitForSelector('.verdetto.ok');
    assert.equal((await salvati()).esiti[id].e, 1);
  });

  await t.test('dati salvati dalla versione 0.3: si aprono come sono, e Today riparte dalla lezione aperta per ultima', async () => {
    const vecchi = { schema: 1, esiti: { 'A20-2-1-1': { e: 1, t: 1700000000000 }, 'A20-2-1-2': { e: 0, t: 1700000000100 }, 'A09-10-1-1-1': { e: 1, t: 1700000000200 } },
      segni: { 'A20-2-1-3': { s: 1, t: 1700000000300 } }, letti: { 'A20-although': { s: 1, t: 1700000000400 } }, imp: { tema: 'auto', avvio: 'tempo', aiuti: true, lettura: 'short', lezione: 'A20' } };
    await p.evaluate(([k, d]) => { localStorage.setItem(k, JSON.stringify(d)); }, [CHIAVE, vecchi]);
    await p.reload({ waitUntil: 'domcontentloaded' });
    await finche(p, () => !document.documentElement.dataset.avvio && document.querySelector('#vista > *') && D);
    await a('', '#continua');
    assert.deepEqual(await p.evaluate(() => JSON.parse(JSON.stringify(D))), vecchi, 'in memoria gli stessi dati');
    assert.deepEqual(await salvati(), vecchi, 'e nell\'archivio nulla è stato riscritto');
    assert.match(await testo('.capo .mono'), /lesson 17 of 17/);
    assert.equal(await p.getAttribute('#fermata-A20', 'aria-pressed'), 'true');
    assert.match(await testo('#lezione-di-oggi'), /^17Connectors1 \/ 22 rules read, 1 \/ 97 sentences right$/);
    assert.equal(await testo('#ripassa'), 'Review2 sentences to review, mixed with 1 you got rightif you like');
    assert.deepEqual(await p.$$eval('.stop.mezzo', v => v.map(x => x.id)), ['fermata-A09-10', 'fermata-A20']);
    await a('study/A20', '.regola');
    assert.equal(await p.getAttribute('[id="letta-A20-although"]', 'aria-pressed'), 'true');
    // una risposta nuova si aggiunge accanto alle vecchie, nella stessa forma
    await p.evaluate(() => { posizioni['g-A20-2-1'] = 1; });   // sul telefono: la seconda frase
    await a('ex/A20-2-1', '[id="r-A20-2-1-2-0"]');
    await p.fill('[id="r-A20-2-1-2-0"]', 'as');
    await p.click(stretto ? '#controlla' : '[id="check-A20-2-1-2"]');
    await p.waitForSelector('.verdetto.ok');
    const ora = await salvati();
    assert.deepEqual([Object.keys(ora).sort(), ora.schema, ora.esiti['A20-2-1-1'], ora.esiti['A20-2-1-2'].e, ora.imp.lettura], [['esiti', 'imp', 'letti', 'schema', 'segni'], 1, vecchi.esiti['A20-2-1-1'], 1, 'short']);
    assert.deepEqual(Object.keys(ora.esiti['A20-2-1-2']).sort(), ['e', 't']);
  });
});
