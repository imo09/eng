// Prove del motore di eng: correzione delle risposte, confronto delle riscritture, errori da rivedere, avanzamento, unione dei dati.
// I contenuti veri (dati/lezioni.js) entrano nelle prove: così si controlla anche che ogni chiave accetti se stessa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carica, leggi } from './carica.mjs';

const MOTORE = ['../dati/lezioni.js', '20-formati.js', '25-motore.js', '30-archivio.js'];
const m = carica(MOTORE);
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
  const regola = leggi('src/15-eng.css').match(/\n\.teoria \{ --mark:[^}]+\}/);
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
