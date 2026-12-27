// Controlla tools/prove/*.json (aggancio fra regole e frasi, alberi di decisione). Uso: node tools/controlla-prove.mjs [A17]
import fs from 'node:fs';
import path from 'node:path';
import { LEZIONI, semplice, fraseLetta, testo } from './estrai-lezione.mjs';
const QUI = import.meta.dirname, solo = process.argv[2];
let guasti = 0, avvisi = 0;
// per riconoscere una frase fra gli esempi della teoria contano solo lettere e cifre: spazi e punteggiatura cambiano con l'impaginazione
const osso = t => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '');
const guasto = m => { guasti++; console.log('GUASTO ' + m); };
for (const file of fs.readdirSync(path.join(QUI, 'prove')).filter(f => f.endsWith('.json')).sort()) {
  const id = file.replace('.json', '');
  if (solo && solo !== id) continue;
  const l = LEZIONI.find(x => x.id === id);
  if (!l) { guasto(`${file}: nessuna lezione con questo codice`); continue; }
  let d;
  try { d = JSON.parse(fs.readFileSync(path.join(QUI, 'prove', file), 'utf8')); } catch (e) { guasto(`${file}: non è JSON valido (${e.message})`); continue; }
  const sezioni = new Map(l.parti.slice(1).flatMap(p => p.gruppi.flatMap(g => (g.sezioni || []).map(s => [s.id, s]))));
  const gruppi = new Map(l.blocchi.flatMap(b => b.gruppi.map(g => [g.id, g])));
  const frasi = new Map([...gruppi.values()].flatMap(g => g.frasi.map(f => [f.id, f])));
  const teoria = osso(l.parti.map(p => testo(p.html || '') + ' ' + p.gruppi.map(g => (g.sezioni || []).map(x => testo(x.html)).join(' ')).join(' ')).join(' '));
  for (const k of Object.keys(d)) if (!['regole', 'esercizi', 'albero', 'note'].includes(k)) guasto(`${id}: voce sconosciuta "${k}"`);
  const usate = new Set(), nodi = new Set(((d.albero || {}).domande || []).map(q => q.id));
  for (const [sid, r] of Object.entries(d.regole || {})) {
    const s = sezioni.get(sid);
    if (!s) { guasto(`${id}: la sezione ${sid} non esiste`); continue; }
    if (!Array.isArray(r.frasi) || r.frasi.length < 1 || r.frasi.length > 2) guasto(`${sid}: servono 1 o 2 frasi`);
    for (const [fid, indizio] of r.frasi || []) {
      const f = frasi.get(fid);
      if (!f) { guasto(`${sid}: la frase ${fid} non esiste`); continue; }
      if (!semplice(f)) guasto(`${sid}: ${fid} non è una frase semplice`);
      if (usate.has(fid)) guasto(`${sid}: ${fid} è già usata per un'altra regola`);
      usate.add(fid);
      const letta = fraseLetta(f);
      if (typeof indizio !== 'string' || !indizio || !(f.tipo === 'short' ? testo(f.fonte) : f.parti.filter(p => typeof p === 'string').map(testo).join(' \u0000 ')).includes(indizio)) guasto(`${sid}: l'indizio "${indizio}" non sta in un pezzo solo di ${fid}: ${letta}`);
      const piena = f.tipo === 'short' ? null : osso(letta.replace('____', f.chiavi[0][0] === 'Ø' || f.chiavi[0][0] === '-' ? '' : f.chiavi[0][0]));
      if (piena && piena.length > 12) {
        if (osso(testo(s.html)).includes(piena)) guasto(`${sid}: ${fid} è uno degli esempi della regola`);
        else if (teoria.includes(piena)) { avvisi++; console.log(`avviso ${sid}: ${fid} compare altrove nella teoria della lezione`); }
      }
    }
    if (r.via) { if (!d.albero) guasto(`${sid}: "via" senza albero`); else if (!Array.isArray(r.via) || r.via.some(v => v !== 'yes' && v !== 'no')) guasto(`${sid}: "via" è un elenco di yes / no`); else {
      let q = d.albero.domande[0];
      for (const [i, v] of r.via.entries()) { if (!q) { guasto(`${sid}: "via" più lunga dell'albero`); break; } const dopo = q[v]; if (typeof dopo === 'string') q = d.albero.domande.find(x => x.id === dopo); else { if (i !== r.via.length - 1) guasto(`${sid}: "via" continua dopo un esito`); q = null; } }
      if (q) guasto(`${sid}: "via" si ferma su una domanda, non su un esito`);
    } }
  }
  for (const [gid, sid] of Object.entries(d.esercizi || {})) { if (!gruppi.has(gid)) guasto(`${id}: l'esercizio ${gid} non esiste`); if (!sezioni.has(sid)) guasto(`${id}: esercizi.${gid} rimanda a ${sid}, che non esiste`); }
  if (d.albero) {
    const a = d.albero;
    if (!a.titolo || !Array.isArray(a.domande) || !a.domande.length) guasto(`${id}: l'albero vuole titolo e domande`);
    for (const q of a.domande || []) {
      if (!q.id || !q.testo) guasto(`${id}: ogni domanda vuole id e testo`);
      for (const v of ['yes', 'no']) { const x = q[v]; if (typeof x === 'string') { if (!nodi.has(x)) guasto(`${id}: ${q.id}.${v} rimanda a ${x}, che non esiste`); } else if (!x || !x.esito || !x.nota || !x.esempio) guasto(`${id}: ${q.id}.${v} vuole esito, nota, esempio (oppure l'id di un'altra domanda)`); else if (/<(?!\/?span\b)/.test(x.esempio) || /class="(?![sav]")/.test(x.esempio)) guasto(`${id}: ${q.id}.${v}.esempio ammette solo span con classe s, a o v`); }
    }
  }
  const tot = sezioni.size, con = Object.keys(d.regole || {}).length;
  console.log(`${id}: ${con} regole su ${tot} con frasi, ${Object.keys(d.esercizi || {}).length} esercizi agganciati${d.albero ? ', albero di ' + d.albero.domande.length + ' domande' : ''}`);
}
console.log((guasti ? `${guasti} guasti` : 'Tutto a posto') + (avvisi ? `, ${avvisi} avvisi` : ''));
process.exit(guasti ? 1 : 0);
