// Prove del motore di eng: correzione delle risposte, confronto delle riscritture, errori da rivedere, avanzamento, unione dei dati.
// I contenuti veri (dati/lezioni.js) entrano nelle prove: così si controlla anche che ogni chiave accetti se stessa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { carica, leggi, prove, RADICE } from './carica.mjs';

const MOTORE = ['../dati/lezioni.js', '../dati/tempi.js', '20-formati.js', '25-motore.js', '30-archivio.js'];
const PROVE = prove();
const m = carica(MOTORE, { PROVE });
const frase = id => m('indiceFrasi')().get(id).frase;

test('contenuti: ogni frase ha id unico, chiavi per ogni spazio e una chiave che accetta se stessa', () => {
  const lezioni = m('LEZIONI'), visti = new Set();
  assert.ok(lezioni.length >= 1);
  for (const l of lezioni) for (const g of m('gruppiDi')(l)) for (const f of g.frasi) {
    assert.ok(!visti.has(f.id), 'id doppio ' + f.id); visti.add(f.id);
    assert.ok(f.chiavi.length >= 1 && f.chiavi.every(v => v.length >= 1), 'chiavi mancanti in ' + f.id);
    if (f.parti) assert.equal(f.parti.filter(p => typeof p === 'number').length, f.chiavi.length, 'spazi e chiavi diversi in ' + f.id);
    assert.equal(m('correggi')(f, f.chiavi.map(v => v[0])).esito, 'ok', 'la prima variante non passa in ' + f.id);
    assert.ok(Object.keys(m('TIPI')).includes(f.tipo));
  }
  assert.equal(m('indiceFrasi')().size, visti.size);
});

test('correzione: maiuscole, punteggiatura e contrazioni non contano; le varianti della chiave valgono', () => {
  const accetta = m('accetta'), correggi = m('correggi');
  assert.ok(accetta('  WHEREAS ', ['whereas']));
  assert.ok(accetta("Despite the fact that he's sick", ['Despite the fact that he is sick']));
  assert.ok(accetta('he doesn\u2019t know.', ['He does not know']));
  assert.ok(accetta("he's gone", ['he has gone']) && accetta("I'd known", ['I had known']) && accetta('I would go', ["I'd go"]) && accetta('realized', ['realised']));
  assert.ok(!accetta("he's gone", ['he had gone']) && accetta('-', ['\u00d8', '-']));
  assert.ok(!accetta('', ['whereas']) && !accetta('while', ['whereas']));
  const tre = frase('A20-2-1-3');   // Not only - but - also
  assert.deepEqual(JSON.parse(JSON.stringify(correggi(tre, ['not only', 'BUT', 'too']))), { esito: 'no', spazi: [true, true, false] });
  assert.equal(correggi(frase('A20-2-1-2'), ['since']).esito, 'ok');   // As / Since
  const chiave = frase('A20-1-2-3');   // Despite being sick (Despite the fact that he is sick)
  assert.equal(correggi(chiave, ['despite being sick']).esito, 'ok');
  assert.equal(correggi(chiave, ["Despite the fact that he's sick"]).esito, 'ok');
  assert.equal(correggi(chiave, ['Despite he is sick']).esito, 'no');
  assert.equal(correggi(frase('A20-1-3-15'), ['although we had warned him']).esito, 'ok');   // parentesi dentro la chiave: (had)
});

test('doppia chiave: gli spazi decidono, l\'altra versione è facoltativa e si confronta', () => {
  const f = m('gruppiDi')(m('lezioneDi')('A15')).flatMap(g => g.frasi).find(x => x.versione), giuste = f.chiavi.map(v => v[0]), c = r => m('correggi')(f, r);
  assert.equal(c(giuste).esito, 'ok');
  assert.equal(c([...giuste, f.versione]).versione, 'ok');
  assert.equal(c([...giuste, 'Something else.']).esito, 'vedi');
  assert.equal(c(['xyz', f.versione]).esito, 'no');
});

test('tempi verbali: dodici forme (tre tempi per quattro aspetti), ognuna con usi, esempi, segnali e passivo; i rimandi portano a regole che esistono', () => {
  const T = JSON.parse(JSON.stringify(m('TEMPI'))), chiavi = T.tempi.flatMap(([t]) => T.aspetti.map(a => t + '-' + a.id));
  assert.deepEqual([T.tempi.map(t => t[1]), T.aspetti.map(a => a.nome)], [['Past', 'Present', 'Future'], ['Simple', 'Continuous', 'Perfect', 'Perfect Continuous']]);
  assert.deepEqual(Object.keys(T.forme), chiavi);
  const esiste = dove => { const [l, s] = dove.split('/'), lezione = m('lezioneDi')(l); return !!lezione && m('sezioniDi')(lezione).some(x => x.id === s); };
  const segni = new Set(['x', 'small', 'wave', 'waves', 'bar', 'arrow', 'ref', 'brace', 'dotted', 'tag']);
  for (const [k, f] of Object.entries(T.forme)) {
    assert.ok(f.nome && f.forma && f.segnali && f.usi.length >= 1, k);
    assert.equal(f.usi.length, f.passivo.usi.length, k + ': il passivo ha gli stessi usi, nello stesso ordine');
    for (const u of f.usi) { assert.ok(u.titolo && u.esempi.length >= 1 && Object.keys(u.disegno).every(s => segni.has(s)), k); for (const e of u.esempi) assert.match(e, /class="v"/, k); }
    assert.ok(f.passivo.formula.includes('V3') && /class="a"/.test(f.passivo.forma), k);
    for (const u of f.passivo.usi) for (const e of u.esempi) assert.match(e, /class="a".*class="v"/, k + ': nel passivo c\'è sempre un ausiliare prima del verbo');
    assert.ok(esiste(f.regola), k + ': ' + f.regola);
    if (f.passivo.regola) assert.ok(esiste(f.passivo.regola), k + ': ' + f.passivo.regola);
    assert.equal(/<(?!\/?span\b)|[\u2012-\u2015\u00b7]/.test(JSON.stringify(f)), false, k + ': solo span e nessuna lineetta');
  }
  assert.deepEqual(Object.keys(T.forme).filter(k => !T.forme[k].passivo.regola), ['past-perfcont', 'present-perfcont', 'future-cont', 'future-perfcont'], 'senza rimando solo i passivi che le lezioni non hanno');
  assert.equal(T.segni.length, 7);
});

test('inglese britannico: il suono britannico viene prima, le altre varietà hanno sempre la loro etichetta', () => {
  const r = m('raccoltaParole')(), VARIETA = ['British', 'American', 'Australian', 'Canadian', 'Irish', 'Scottish'];
  for (const v of r.words) {
    const quali = v.suoni.map(s => s[0]), varieta = quali.filter(q => VARIETA.includes(q));
    if (varieta.length) assert.equal(varieta[0], 'British', v.p + ': la prima varietà è la britannica');
    // un suono senza etichetta non usa segni che sono solo dell'americano (r colorata, t battuta)
    for (const [quale, ipa] of v.suoni) if (quale !== 'American') assert.equal(/[\u025a\u025d\u027e]/.test(ipa), false, v.p + ' ' + ipa);
  }
  assert.deepEqual([...r.words.filter(v => v.suoni.some(s => s[0] === 'American')).map(v => v.p)], ['chance', 'maths', 'vase']);
});

test('parole: ogni parola una volta sola, con suoni e significati insieme; ricerca per testo e lezione', () => {
  const r = m('raccoltaParole')(), cerca = (...x) => [...m('cercaParole')(...x)].map(v => v.p), voce = p => r.words.find(w => w.p === p);
  for (const [nome, elenco] of Object.entries(r)) assert.equal(new Set(elenco.map(v => v.p.toLowerCase())).size, elenco.length, nome + ': voci doppie');
  // la stessa trascrizione non compare in due voci: vorrebbe dire che una parola è rimasta divisa in due
  const suoni = r.words.flatMap(v => v.suoni.map(s => s[1]));
  assert.equal(new Set(suoni).size, suoni.length);
  assert.deepEqual(JSON.parse(JSON.stringify(voce('maths').suoni)), [['British', '/m\u00e6\u03b8s/'], ['American', '/m\u00e6\u03b8/']]);
  assert.deepEqual([...voce('maths').lez], ['A02', 'A12']);
  assert.equal(voce('whilst').suoni[0][1], '/wa\u026alst/');
  assert.ok(r.words.every(v => (v.suoni.length || v.sensi.length) && v.lez.length));
  assert.equal(cerca('words', 'hail', '').join(), 'hail shower');
  assert.ok(cerca('words', 'american', '').includes('vase'));
  assert.ok(cerca('verbs', 'gone', '').includes('go'));
  assert.equal(cerca('words', '', 'A20').length, 0);
});

test('parole nei testi: ogni parola toccabile porta a una voce che esiste, mai dentro un rimando', () => {
  const ids = new Set(m('PAROLE').map(v => v.id)), testo = JSON.stringify(m('LEZIONI'));
  const usate = [...testo.matchAll(/class=\\"termine\\" data-w=\\"([\w-]+)\\"/g)].map(x => x[1]);
  assert.ok(usate.length > 300);
  assert.deepEqual(usate.filter(i => !ids.has(i)), []);
  assert.equal(/<a [^>]*>(?:(?!<\/a>).)*class=\\"termine/.test(testo), false);
  // le voci irregolari non si collegano al loro infinito fra parentesi: direbbero la risposta
  assert.equal(/class=\\"aiuto\\">[^<]*<button[^>]*data-w=\\"(?:tear)/.test(testo), false);
});

test('teoria: ogni sezione ha un id unico e i rimandi interni portano a una sezione che esiste', () => {
  const ids = new Set(m('LEZIONI').flatMap(l => m('sezioniDi')(l)).map(s => s.id)), tutte = m('LEZIONI').flatMap(l => m('sezioniDi')(l));
  assert.equal(ids.size, tutte.length);
  for (const l of m('LEZIONI')) for (const [, meta] of JSON.stringify(l.parti).matchAll(/#study\/[\w-]+\/([\w-]+)/g)) assert.ok(ids.has(meta), 'rimando perso: ' + meta);
});

test('disegni: ogni colore scritto nei disegni delle lezioni è un nome che lo stile della teoria conosce', () => {
  // un nome senza valore non dà errore: il browser riempie di nero, e riquadri e scritte spariscono
  const regola = leggi('src/15-eng.css').match(/\n\.teoria, \.regola \{ --mark:[^}]+\}/);
  assert.ok(regola, 'in 15-eng.css manca la regola con i nomi dei disegni');
  const noti = new Set([...regola[0].matchAll(/(--[\w-]+):/g)].map(x => x[1]));
  const dati = leggi('dati/lezioni.js');
  assert.deepEqual([...new Set([...dati.matchAll(/var\((--[\w-]+)/g)].map(x => x[1]))].filter(n => !noti.has(n)), [], 'nomi senza valore');
  // nei disegni nessun colore scritto a mano: sfuggirebbe ai temi
  assert.deepEqual([...new Set([...dati.matchAll(/(?:fill|stroke)=\\"(?!none|var\(|currentColor)([^"\\]+)/g)].map(x => x[1]))], []);
});

test('riscritture: uguale alla chiave è giusta, diversa si confronta, vuota è sbagliata', () => {
  const correggi = m('correggi'), f = frase('A20-1-1-2');
  assert.equal(correggi(f, ["even though carol doesn't like exotic food she came to the thai restaurant with us"]).esito, 'ok');
  assert.equal(correggi(f, ['She came to the Thai restaurant with us even though Carol does not like exotic food.']).esito, 'vedi');
  assert.equal(correggi(f, ['  ']).esito, 'no');
  const d = m('confronta')('Even though Carol hates exotic food she came', "Even though Carol doesn't like exotic food, she came");
  assert.equal(d.tua.filter(x => !x.ok).map(x => x.p).join(' '), 'hates');
  assert.equal(d.chiave.filter(x => !x.ok).map(x => x.p).join(' '), "doesn't like");
});

test('errori da rivedere: entra chi sbaglia o è segnata, esce con la risposta giusta; il segno esce solo in ripasso', () => {
  const dati = m('datiNuovi')(), registra = m('registra'), rivedi = () => [...m('daRivedere')(dati)];
  assert.deepEqual(rivedi(), []);
  registra(dati, 'A20-1-2-1', false, { quando: 1 });
  m('segna')(dati, 'A20-1-2-2', true, 2);
  assert.deepEqual(rivedi().sort(), ['A20-1-2-1', 'A20-1-2-2']);
  registra(dati, 'A20-1-2-1', true, { quando: 3 });
  registra(dati, 'A20-1-2-2', true, { quando: 4 });   // giusta fuori dal ripasso: il segno resta
  assert.deepEqual(rivedi(), ['A20-1-2-2']);
  registra(dati, 'A20-1-2-2', true, { ripasso: true, quando: 5 });
  assert.deepEqual(rivedi(), []);
});

test('avanzamento: sezioni lette e frasi giuste, per lezione e per gruppo', () => {
  const dati = m('datiNuovi')(), l = m('lezioneDi')('A20'), g = m('gruppiDi')(l)[1];
  assert.equal(m('avanzamento')(dati, l).stato, 'To start');
  m('leggi')(dati, m('sezioniDi')(l)[0].id, true, 1);
  m('registra')(dati, g.frasi[0].id, true, { quando: 2 });
  m('registra')(dati, g.frasi[1].id, false, { quando: 3 });
  const a = m('avanzamento')(dati, l);
  assert.equal([a.lette, a.giuste, a.fatte, a.stato].join(), '1,1,2,In progress');
  assert.deepEqual(JSON.parse(JSON.stringify(m('contaGruppo')(dati, g))), { frasi: g.frasi.length, fatte: 2, giuste: 1 });
});

test('sessione mista: quante frasi chieste, senza ripetizioni, solo dei tipi scelti', () => {
  const ids = m('estrai')(10, { tipi: ['gap'] }, () => 0.5);
  assert.equal(ids.length, 10);
  assert.equal(new Set(ids).size, 10);
  assert.ok(ids.every(id => frase(id).tipo === 'gap'));
  assert.equal(m('estrai')(5, { lezioni: ['nessuna'] }).length, 0);
});

test('dati: forma controllata, unione che tiene la voce più recente, riassunto', () => {
  const nuovi = m('datiNuovi'), unisci = m('unisciDati');
  const miei = nuovi(), altri = nuovi();
  m('registra')(miei, 'A20-1-2-1', false, { quando: 10 });
  m('registra')(altri, 'A20-1-2-1', true, { quando: 20 });
  m('registra')(altri, 'A20-1-2-2', false, { quando: 5 });
  miei.imp.lettura = 'short';
  const insieme = unisci(miei, altri);
  assert.equal(insieme.esiti['A20-1-2-1'].e, 1);
  assert.equal(insieme.esiti['A20-1-2-2'].e, 0);
  assert.equal(insieme.imp.lettura, 'short');
  assert.equal(m('novitaUnione')(miei, altri), '2 newer answers');
  assert.equal(m('novitaUnione')(insieme, altri), '');
  assert.equal(m('riassuntoDati')(insieme), '2 answers');
  assert.throws(() => m('controlla')({ esiti: [] }));
  assert.equal(m('controlla')({ esiti: { x: { e: 1, t: '7' } }, altro: 1 }).altro, 1);
});

// ---------- identità "Linea": numeri delle lezioni, lezione di oggi, Try, Decide, ripasso ----------

test('lezioni numerate da 1 a 19 solo a vista: l\'ordine è quello dei contenuti e i codici restano l\'identità', () => {
  const lezioni = m('LEZIONI');
  assert.deepEqual(lezioni.map(l => m('numeroLezione')(l)), lezioni.map((l, i) => i + 1));
  assert.equal(lezioni.length, 19);
  assert.equal(m('nomeLezione')(m('lezioneDi')('A17')), '15 Articles');
  assert.equal(m('nomeLezione')(m('lezioneDi')('A09-10')), '9 Reported Speech and Reporting Verbs');
  assert.equal(m('numeroLezione')(m('lezioneDi')('A20')), 17);
  assert.equal(m('nomeLezione')(m('lezioneDi')('A21')), '18 Idioms');
  assert.equal(m('nomeLezione')(m('lezioneDi')('A22')), '19 Used to, be used to, get used to');
  // gli id delle frasi e delle sezioni portano ancora il codice della lezione, non il numero
  for (const l of lezioni) {
    assert.ok(m('gruppiDi')(l).every(g => g.id.startsWith(l.id + '-') && g.frasi.every(f => f.id.startsWith(g.id + '-'))), l.id);
    assert.ok(m('sezioniDi')(l).every(s => s.id.startsWith(l.id + '-')), l.id);
  }
});

test('lezione di oggi: l\'ultima aperta o scelta, altrimenti la prima non finita; la prossima regola è la prima non letta', () => {
  const dati = m('datiNuovi')(), oggi = () => m('lezioneDiOggi')(dati).id, a01 = m('lezioneDi')('A01');
  assert.equal(oggi(), 'A01');
  for (const s of m('sezioniDi')(a01)) m('leggi')(dati, s.id, true, 1);
  assert.equal(oggi(), 'A01', 'lette le regole ma non fatte le frasi: non è finita');
  for (const g of m('gruppiDi')(a01)) for (const f of g.frasi) m('registra')(dati, f.id, true, { quando: 2 });
  assert.equal(oggi(), 'A02', 'finita la prima, tocca alla seconda');
  dati.imp.lezione = 'A17';
  assert.equal(oggi(), 'A17', 'la scelta di chi studia viene prima');
  dati.imp.lezione = 'A99';
  assert.equal(oggi(), 'A02', 'un codice che non esiste più non blocca');
  const a17 = m('lezioneDi')('A17'), sezioni = m('sezioniDi')(a17);
  assert.equal(m('prossimaRegola')(dati, a17).id, sezioni[0].id);
  m('leggi')(dati, sezioni[0].id, true, 3);
  assert.equal(m('prossimaRegola')(dati, a17).id, sezioni[1].id);
  for (const s of sezioni) m('leggi')(dati, s.id, true, 4);
  assert.equal(m('prossimaRegola')(dati, a17), null);
  // una sezione senza titolo prende numero e nome dal suo gruppo
  const vocaboli = sezioni.find(s => s.id === 'A17-vocabulary');
  assert.deepEqual(JSON.parse(JSON.stringify(m('nomeSezione')(a17, vocaboli))), { n: '4.1', titolo: 'Vocabulary' });
  assert.deepEqual(JSON.parse(JSON.stringify(m('nomeSezione')(a17, sezioni[0]))), { n: '2.1.1', titolo: 'One, not specific' });
});

test('dati di Try e Decide: il controllo non trova guasti, e ogni aggancio porta a frasi e sezioni che esistono', () => {
  const esito = spawnSync(process.execPath, [path.join(RADICE, 'tools', 'controlla-prove.mjs')], { encoding: 'utf8' });
  assert.equal(esito.status, 0, esito.stdout);
  assert.ok(Object.keys(PROVE).length >= 1);
  for (const [lezione, d] of Object.entries(PROVE)) {
    const l = m('lezioneDi')(lezione), sezioni = new Set(m('sezioniDi')(l).map(s => s.id));
    for (const [sezione, r] of Object.entries(d.regole || {})) {
      assert.ok(sezioni.has(sezione), sezione);
      const frasi = m('frasiDiProva')(lezione, sezione);
      assert.equal(frasi.length, r.frasi.length, sezione);
      for (const { voce, indizio } of frasi) {
        const a = m('aggancio')(voce.frase.id);
        assert.deepEqual([a.lezione.id, a.sezione.id, a.indizio], [lezione, sezione, indizio]);
        if (r.via) assert.ok(m('percorri')(d.albero, r.via).esito, sezione + ': il percorso arriva a un esito');
      }
    }
  }
});

test('rimando alla regola: dalla tabella delle regole con indizio e percorso, altrimenti dall\'esercizio; una lezione senza dati regge', () => {
  const aggancio = id => { const a = m('aggancio')(id); return a && [a.lezione.id, a.sezione.id, a.indizio, a.via && [...a.via]]; };
  assert.deepEqual(aggancio('A17-7-1-1'), ['A17', 'A17-a-meaning', 'idea', ['no', 'yes']]);
  assert.deepEqual(aggancio('A17-1-1-22'), ['A17', 'A17-a-an-sound', 'egg', null]);
  assert.deepEqual(aggancio('A20-1-2-1'), ['A20', 'A20-rewrite', null, null], 'dal gruppo della frase');
  assert.equal(aggancio('A17-1-1-1'), null, 'frase senza regola conosciuta');
  assert.equal(aggancio('non-esiste'), null);
  // senza il file di una lezione: niente Try, niente albero, nessun rimando, nessun errore
  const senza = carica(MOTORE, { PROVE: {} });
  assert.deepEqual([...senza('frasiDiProva')('A17', 'A17-a-meaning')], []);
  assert.equal(senza('aggancio')('A17-7-1-1'), null);
  assert.equal(senza('proveDi')('A17').albero, undefined);
  const mai = carica(MOTORE);   // la costante PROVE non c'è proprio
  assert.equal(mai('aggancio')('A17-7-1-1'), null);
});

test('Decide: il percorso segue le risposte fino all\'esito, in ogni albero; ogni domanda si raggiunge', () => {
  const percorri = m('percorri'), a17 = PROVE.A17.albero;
  const p = (albero, via) => JSON.parse(JSON.stringify(percorri(albero, via)));
  assert.deepEqual([p(a17, []).domanda.id, p(a17, []).esito, p(a17, []).passi], ['q1', null, []]);
  assert.equal(p(a17, ['yes']).esito.esito, 'the');
  assert.deepEqual(p(a17, ['no']).passi, [{ id: 'q1', testo: 'Do we know which one?', risposta: 'no' }]);
  assert.equal(p(a17, ['no']).domanda.id, 'q2');
  assert.equal(p(a17, ['no', 'yes']).esito.esito, 'a / an');
  assert.equal(p(a17, ['no', 'no']).esito.esito, '\u00d8');
  assert.equal(p(a17, ['yes', 'no']).passi.length, 1, 'dopo un esito il percorso è finito');
  assert.equal(p(a17, ['forse']).domanda.id, 'q1');
  assert.deepEqual([p(null, ['yes']).domanda, p(null, ['yes']).esito], [null, null]);
  for (const [lezione, d] of Object.entries(PROVE)) {
    if (!d.albero) continue;
    const viste = new Set(), esiti = [];
    const gira = via => { const r = percorri(d.albero, via); if (r.esito) { esiti.push(r.esito.esito); return; } assert.ok(r.domanda && via.length < 20, lezione); viste.add(r.domanda.id); gira([...via, 'yes']); gira([...via, 'no']); };
    gira([]);
    assert.equal(viste.size, d.albero.domande.length, lezione + ': domande raggiunte');
    assert.equal(esiti.length, d.albero.domande.length + 1, lezione + ': un albero a due rami ha un esito in più delle domande');
  }
});

test('tasti delle risposte: solo dove l\'insieme è chiuso (articoli, scelte scritte nella frase), altrove si scrive', () => {
  const tasti = id => { const t = m('tastiPer')(frase(id)); return t && [...t]; };
  assert.deepEqual(tasti('A17-1-1-22'), ['a', 'an', 'the', '\u00d8']);
  assert.deepEqual(tasti('A17-1-2-1'), ['the', 'a', '\u00d8'], 'le scelte del tipo short, nell\'ordine della frase');
  assert.equal(tasti('A20-2-1-1'), null);
  assert.equal(tasti('A20-1-1-1'), null);
  assert.equal(tasti('A18-3-1-1'), null, 'un corsivo che non è un elenco di scelte');
  // ogni tasto offerto è una risposta che la correzione sa leggere, e fra i tasti c'è sempre quella giusta
  for (const { frase: f } of m('indiceFrasi')().values()) {
    const t = m('tastiPer')(f);
    if (t) for (const varianti of f.chiavi) assert.ok(t.some(x => m('accetta')(x, varianti)), f.id);
  }
});

test('dieci frasi: della lezione, senza ripetizioni, prima quelle mai provate', () => {
  const dati = m('datiNuovi')(), l = m('lezioneDi')('A20'), tutte = m('gruppiDi')(l).flatMap(g => g.frasi.map(f => f.id));
  const prime = m('dieciFrasi')(dati, l);
  assert.deepEqual([prime.length, new Set(prime).size, prime.every(id => tutte.includes(id))], [10, 10, true]);
  for (const id of tutte.slice(0, tutte.length - 4)) m('registra')(dati, id, true, { quando: 1 });
  const dopo = m('dieciFrasi')(dati, l), nuove = tutte.slice(-4);
  assert.deepEqual([...dopo.slice(0, 4)].sort(), [...nuove].sort(), 'le quattro mai provate vengono prima');
  assert.equal(dopo.length, 10);
  assert.equal(m('dieciFrasi')(dati, m('lezioneDi')('A08'), 100).length, m('gruppiDi')(m('lezioneDi')('A08')).flatMap(g => g.frasi).length);
});

test('ripasso: al massimo 8 da rivedere, più qualche giusta in minoranza (circa una ogni tre, da 1 a 3), mescolate; mai programmato', () => {
  const quote = (s, g) => { const q = m('quoteRipasso')(s, g); return [q.s, q.g]; };
  assert.deepEqual([quote(0, 50), quote(1, 50), quote(2, 50), quote(3, 50), quote(4, 50), quote(5, 50), quote(6, 50), quote(7, 50), quote(8, 50), quote(30, 50)],
    [[0, 0], [1, 1], [2, 1], [3, 1], [4, 1], [5, 2], [6, 2], [7, 2], [8, 3], [8, 3]]);
  assert.deepEqual([quote(6, 0), quote(6, 1), quote(8, 2)], [[6, 0], [6, 1], [8, 2]], 'non più giuste di quelle che ci sono');
  for (let s = 2; s <= 40; s++) { const [a, b] = quote(s, 99); assert.ok(b >= 1 && b <= 3 && b < a, 'giuste in minoranza con ' + s); }
  const dati = m('datiNuovi')(), a17 = m('gruppiDi')(m('lezioneDi')('A17')).flatMap(g => g.frasi.map(f => f.id)), a01 = m('gruppiDi')(m('lezioneDi')('A01')).flatMap(g => g.frasi.map(f => f.id));
  assert.deepEqual([...m('componiRipasso')(dati)], [], 'niente da rivedere: nessuna sessione');
  a17.slice(0, 12).forEach(id => m('registra')(dati, id, false, { quando: 1 }));
  a17.slice(12, 20).forEach(id => m('registra')(dati, id, true, { quando: 1 }));
  a01.slice(0, 30).forEach(id => m('registra')(dati, id, true, { quando: 1 }));
  m('segna')(dati, a17[12], true, 2);   // giusta ma segnata "To review": sta fra quelle da rivedere, non fra le giuste
  const sbagliate = new Set([...a17.slice(0, 12), a17[12]]), giuste = new Set(a17.slice(13, 20));
  for (let giro = 0; giro < 20; giro++) {
    const ids = [...m('componiRipasso')(dati)];
    assert.deepEqual([ids.length, new Set(ids).size, ids.filter(id => sbagliate.has(id)).length, ids.filter(id => giuste.has(id)).length], [11, 11, 8, 3], 'otto da rivedere e tre giuste della stessa lezione');
  }
  // l'ordine è mescolato: con un caso fisso le giuste non stanno tutte in fondo né tutte in testa
  let seme = 7; const caso = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
  const posti = [...m('componiRipasso')(dati, caso)].map((id, i) => giuste.has(id) ? i : -1).filter(i => i >= 0);
  assert.notDeepEqual(posti, [8, 9, 10]);
  assert.notDeepEqual(posti, [0, 1, 2]);
  // nessuna giusta nella lezione delle sbagliate: si prendono dalle altre
  const altri = m('datiNuovi')();
  a17.slice(0, 3).forEach(id => m('registra')(altri, id, false, { quando: 1 }));
  a01.slice(0, 5).forEach(id => m('registra')(altri, id, true, { quando: 1 }));
  const misti = [...m('componiRipasso')(altri)];
  assert.deepEqual([misti.length, misti.filter(id => a01.includes(id)).length], [4, 1]);
  // nei dati non c'è nessuna scadenza: solo esiti, segni e sezioni lette, come nella versione 0.3
  assert.deepEqual(Object.keys(dati).sort(), ['esiti', 'imp', 'letti', 'schema', 'segni']);
});

test('compatibilità: i dati salvati dalla versione 0.3 si leggono come sono, con le stesse chiavi e lo stesso schema', () => {
  // una copia come la scriveva la 0.3.1: preferenza "lettura", lezione aperta per ultima, esiti, segni e sezioni lette con il loro momento
  const vecchi = { schema: 1, esiti: { 'A20-2-1-1': { e: 1, t: 1700000000000 }, 'A17-1-1-22': { e: 0, t: 1700000000500 }, 'A09-10-1-1-1': { e: 1, t: 5 } },
    segni: { 'A17-1-1-22': { s: 1, t: 1700000000600 } }, letti: { 'A20-although': { s: 1, t: 1700000000700 }, 'A17-a-meaning': { s: 0, t: 8 } },
    imp: { tema: 'scuro', avvio: 'tocco', aiuti: false, lettura: 'short', lezione: 'A20' } };
  const letti = JSON.parse(JSON.stringify(m('controlla')(JSON.parse(JSON.stringify(vecchi)))));
  assert.deepEqual(letti, vecchi, 'niente si sposta e niente si perde');
  assert.equal(m('SCHEMA'), 1, 'lo schema non è cambiato: una copia della 0.4 si apre anche nella 0.3');
  assert.deepEqual([...m('TAVOLE')], ['esiti', 'segni', 'letti']);
  assert.equal(m('CHIAVE_DATI'), '{{NOME}}-dati');
  // gli id salvati indicano ancora frasi e sezioni che esistono, e contano nell'avanzamento e nel ripasso
  assert.ok(Object.keys(vecchi.esiti).every(id => m('indiceFrasi')().has(id)));
  const sezioni = new Set(m('LEZIONI').flatMap(l => m('sezioniDi')(l)).map(s => s.id));
  assert.ok(Object.keys(vecchi.letti).every(id => sezioni.has(id)));
  assert.equal(m('lezioneDiOggi')(letti).id, 'A20');
  assert.deepEqual([...m('daRivedere')(letti)], ['A17-1-1-22']);
  const a = m('avanzamento')(letti, m('lezioneDi')('A20'));
  assert.deepEqual([a.lette, a.giuste], [1, 1]);
  // l'unione fra una copia vecchia e una nuova tiene, voce per voce, la più recente: la regola letta con Try è una voce come le altre
  const nuovi = m('datiNuovi')();
  m('leggi')(nuovi, 'A17-a-meaning', true, 1800000000000);
  m('registra')(nuovi, 'A17-1-1-22', true, { quando: 1800000000000 });
  const insieme = m('unisciDati')(letti, nuovi);
  assert.deepEqual([insieme.letti['A17-a-meaning'].s, insieme.esiti['A17-1-1-22'].e, insieme.esiti['A20-2-1-1'].e, insieme.imp.lezione], [1, 1, 1, 'A20']);
  // il pacchetto esportato dalla 0.3 si importa
  const copia = JSON.stringify({ app: '{{NOME}}', versione: 'una vecchia', esportato: '2026-01-01T00:00:00.000Z', dati: vecchi });
  assert.deepEqual(JSON.parse(JSON.stringify(m('apriPacchetto')(copia))), vecchi);
});
