// Prove a schermo delle schermate di eng: Progress, Study, Practice, un esercizio sul telefono (una frase alla volta)
// e su schermo largo (tutto il gruppo), la riscrittura con confronto, il ripasso degli errori. Stesse misure e temi della dotazione.
import assert from 'node:assert/strict';
import { giri, apri, finche, composta, CHIAVE } from './banco.mjs';

giri('schermate di eng', async ({ t, p, largo, immagine }) => {
  const stretto = largo < 700;   // telefono: una frase alla volta
  const a = async (percorso, selettore) => { await p.evaluate(h => { location.hash = h; }, percorso); await p.waitForSelector(selettore); };
  const salvati = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), CHIAVE);

  await t.test('Progress: la risposta in alto, poche lezioni a vista e le altre a un tocco, la barra delle sezioni', async () => {
    await apri(p);
    await p.waitForSelector('#continua');
    assert.match(await p.textContent('.risposta'), /^0 \/ \d{4} sentences right$/);
    assert.deepEqual(await p.$$eval('#sezioni a', v => v.map(x => [x.textContent, x.getAttribute('aria-current')])), [['Progress', 'page'], ['Study', null], ['Practice', null]]);
    assert.equal(await p.$$eval('details.sezione', v => v.length), 5);
    await p.click('#lez-A01 summary');
    await p.waitForSelector('#lez-A01 progress');
    await composta(p, 'Progress');
    await immagine('eng-progress');
    await p.click('#altre-lezioni');
    assert.equal(await p.$$eval('details.sezione', v => v.length), 17);
    await composta(p, 'Progress con tutte le lezioni');
    await p.click('#altre-lezioni');
  });

  await t.test('Study: si sceglie la lezione, le sezioni si segnano lette, "In short" mostra il riassunto', async () => {
    await a('study/A20', '.sez');
    assert.equal(await p.textContent('#titolo'), 'Connectors');
    await p.click('.letta');
    assert.equal(await p.getAttribute('.letta', 'aria-pressed'), 'true');
    assert.equal(Object.keys((await salvati()).letti).length, 1);
    await p.click('#lettura-short');
    await p.waitForSelector('.teoria .uses');
    assert.ok(await p.$('.teoria .s') && await p.$('.teoria .v'));
    await composta(p, 'Study, in breve');
    await p.click('#lettura-full');
    await p.selectOption('#scelta-lezione', 'A01');
    await finche(p, () => document.getElementById('titolo').textContent === 'Past Tenses');
    await immagine('eng-study');
  });

  await t.test('Study: ogni lezione si apre senza scorrere di lato; sul telefono le tabelle con gli esempi sono a colonna unica', async () => {
    const codici = await p.$$eval('#scelta-lezione option', v => v.map(o => o.value));
    assert.equal(codici.length, 17);
    for (const codice of codici) {
      await a('study/' + codice, '.sez');
      await finche(p, c => document.getElementById('scelta-lezione').value === c, codice);
      const stato = await p.evaluate(() => {
        for (const s of document.querySelectorAll('#vista > details > summary')) if (!s.parentElement.open) s.click();
        return new Promise(ok => setTimeout(() => ok({ largo: document.documentElement.scrollWidth - document.documentElement.clientWidth, senzaDisegno: [...document.querySelectorAll('.teoria svg')].filter(s => !s.getBoundingClientRect().height).length,
          stretta: [...document.querySelectorAll('table.impila')].filter(t => t.scrollWidth > t.parentElement.clientWidth + 1).length, celle: [...document.querySelectorAll('table.impila td')].map(c => getComputedStyle(c).display).filter((d, i, v) => v.indexOf(d) === i).join() }), 60));
      });
      assert.ok(stato.largo <= 0, codice + ' scorre di lato di ' + stato.largo);
      assert.equal(stato.senzaDisegno, 0, codice + ': timeline vuote');
      if (stretto) { assert.equal(stato.stretta, 0, codice + ': tabella con esempi più larga dello schermo'); assert.ok(['block', 'none,block', 'block,none', ''].includes(stato.celle), codice + ' ' + stato.celle); }
      else assert.ok(!stato.celle.includes('block'), codice);
    }
  });

  await t.test('Study: un rimando interno apre il gruppo giusto e ci porta', async () => {
    await a('study/A16', '.sez');
    await a('study/A16/A16-time-at', '[id="A16-time-at"]');
    await finche(p, () => { const r = document.getElementById('A16-time-at').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; });
  });

  await t.test('Words: vocaboli, pronunce e verbi di tutte le lezioni, con ricerca e filtro', async () => {
    await a('study/A01', '#apri-parole');
    await p.click('#apri-parole');
    await p.waitForSelector('.parola');
    await composta(p, 'Words');
    await immagine('eng-words');
    await p.fill('#cerca', 'hail');
    assert.equal(await p.$$eval('.parola', v => v.length), 1);
    await p.fill('#cerca', '');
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
    // ogni scheda, anche la più lunga, sta nello schermo: sopra o sotto la parola
    await a('study/A11', '.termine[data-w="marry"]').catch(() => {});
    for (const w of await p.$$eval('.termine', v => [...new Set(v.filter(n => n.checkVisibility()).map(n => n.dataset.w))])) {
      const s = await p.evaluate(async w => { const n = [...document.querySelectorAll(`.termine[data-w="${w}"]`)].find(n => n.checkVisibility()); n.scrollIntoView({ block: 'center' }); await new Promise(requestAnimationFrame); n.click(); const q = document.querySelector('.scheda-parola'), r = q && q.getBoundingClientRect(); chiudiInfo(); return r && [r.top, r.bottom, innerHeight]; }, w);
      assert.ok(s && s[0] >= 0 && s[1] <= s[2], w + ' ' + s);
    }
  });

  await t.test('Practice: gli esercizi hanno i gruppi della scheda; la sessione mista sta in una riga e ogni filtro si apre da solo', async () => {
    await a('practice/A20', '#pr-A20 a.voce');
    assert.deepEqual(await p.$$eval('#pr-A20 a.voce .voce-titolo', v => v.map(x => x.textContent.slice(0, 3))), ['1.1', '1.2', '1.3', '2.1', '2.2']);
    assert.equal(await p.$eval('#mista', d => d.open), false);
    await composta(p, 'Practice');
    await immagine('eng-practice');
    await p.click('#mista > summary');
    assert.deepEqual(await p.$$eval('#mista .sezione', v => v.map(d => d.open)), [false, false]);
    await p.click('#filtro-tipi > summary');
    await p.click('#tipo-rewrite');
    assert.match(await p.textContent('#mista > summary .sezione-riassunto'), /1 type/);
    await p.click('#filtro-lezioni > summary');
    await p.click('#filtro-A05');
    assert.equal(await p.textContent('#filtro-lezioni > summary .sezione-riassunto'), 'A05');
    await composta(p, 'Practice con i filtri aperti');
    await immagine('eng-filtri');
    await p.click('#avvia-mista');
    await p.waitForSelector('.frase');
    assert.ok((await p.$$eval('.frase', v => v.map(x => x.id))).every(id => id.startsWith('f-A05-')));
    assert.ok(await p.$('.frase textarea'));
    await a('practice/A20', '#pr-A20 a.voce');
    await p.click('#tipo-tutti');
    await p.click('#filtro-tutti');
    await p.click('#mista > summary');
  });

  await t.test('un esercizio: sul telefono una frase alla volta, su schermo largo tutto il gruppo', async () => {
    await a('practice/A20', '#pr-A20 a.voce');
    await p.click('a[href="#ex/A20-2-1"]');
    await p.waitForSelector('.frase');
    assert.equal(await p.$$eval('.frase', v => v.length), stretto ? 1 : 23);
    assert.equal(await p.getAttribute('#r-A20-2-1-1-0', 'autocorrect'), 'off');
    if (stretto) {
      assert.equal(await p.$eval('#sezioni', n => getComputedStyle(n).display), 'none');
      assert.equal(await p.$eval('#parole-A20-2-1', d => d.open), false, 'sul telefono la lista di parole parte chiusa');
      await p.click('#parole-A20-2-1 summary');
      await p.click('#parola-A20-2-1-1');   // Whereas, dalla lista di parole
      await p.click('#parole-A20-2-1 summary');
      await p.click('#controlla');
      await p.waitForSelector('.banda.ok');
      await composta(p, 'frase giusta');
      await p.click('#avanti');
      await p.fill('#r-A20-2-1-2-0', 'because');
      await p.press('#r-A20-2-1-2-0', 'Enter');
      await p.waitForSelector('.banda.no');
      assert.equal(await p.textContent('.chiave'), 'As / Since');
      await composta(p, 'frase sbagliata');
    } else {
      assert.equal(await p.$$eval('.lato a.voce', v => v.length), largo >= 900 ? 5 : 0);
      await p.fill('#r-A20-2-1-1-0', 'whereas');
      await p.fill('#r-A20-2-1-2-0', 'because');
      await p.click('#controlla-tutte');
      await p.waitForSelector('.banda.no');
      assert.equal(await p.$$eval('.banda', v => v.map(x => x.textContent).join()), 'Correct,Not quiteMark as right');
      await composta(p, 'gruppo intero');
    }
    const esiti = (await salvati()).esiti;
    assert.deepEqual([esiti['A20-2-1-1'].e, esiti['A20-2-1-2'].e], [1, 0]);
    await immagine('eng-esercizio');
  });

  await t.test('riscrittura: diversa dalla chiave si confronta e decide chi studia; l\'errore va nel ripasso e ne esce', async () => {
    await a('ex/A20-1-1', 'textarea');
    await p.fill('#r-A20-1-1-1-0', 'On the contrary Pam enjoys literature');
    await p.click(stretto ? '#controlla' : '#check-A20-1-1-1');
    await p.waitForSelector('.banda.vedi');
    assert.ok(await p.$('.esito del') && await p.$('.esito ins'));
    await composta(p, 'confronto');
    await p.click('#torto-A20-1-1-1');
    await finche(p, () => document.querySelector('.banda.no'));
    await a('practice', '#ripassa');
    assert.equal(await p.textContent('.interno .mono'), '2');
    await composta(p, 'Practice con errori');
    await p.click('#ripassa');
    await p.waitForSelector('.frase');
    assert.equal(await p.textContent('#titolo'), 'Mistakes review');
    const primo = await p.$eval('.frase input, .frase textarea', c => c.id);   // A20-1-1-1 (riscrittura) viene prima di A20-2-1-2
    assert.equal(primo, 'r-A20-1-1-1-0');
    await p.fill('#r-A20-1-1-1-0', 'Pam really enjoys literature. On the contrary, her brother hates it.');
    await p.click(stretto ? '#controlla' : '#check-A20-1-1-1');
    await p.waitForSelector('.banda.ok');
    await a('practice', '#ripassa');
    assert.equal(await p.textContent('.interno .mono'), '1');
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
    await p.waitForSelector('.banda.no');
    await composta(p, 'doppia chiave, sbagliata');
    await p.click(`[id="ragione-${id}"]`);
    await p.waitForSelector('.banda.ok');
    assert.equal((await salvati()).esiti[id].e, 1);
  });
});
