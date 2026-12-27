// Stampa, per una lezione, le sezioni di teoria (le regole) e le frasi semplici candidate a "Try": serve a chi compila tools/prove/<lezione>.json.
// Uso: node tools/estrai-lezione.mjs A17
import fs from 'node:fs';
import path from 'node:path';
const QUI = import.meta.dirname;
const { LEZIONI } = new Function(fs.readFileSync(path.join(QUI, '..', 'dati', 'lezioni.js'), 'utf8') + ';return { LEZIONI }')();
export const testo = html => String(html).replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, '\'').replace(/\s+/g, ' ').trim();
// la frase come si legge, con ____ al posto dello spazio
export const fraseLetta = f => f.tipo === 'short' ? testo(f.fonte.replace(/<em>(.*?)<\/em>/, '[$1]')) : testo((f.parti || []).map(p => typeof p === 'number' ? '____' : p).join(''));
// semplice: uno spazio solo (o una scelta), corta (anche un dialogo di due battute)
export const semplice = f => (f.tipo === 'short' && /<em>/.test(f.fonte || '')) || (f.tipo === 'gap' && f.chiavi.length === 1 && f.parti && fraseLetta(f).length <= 110);
export const lezione = id => LEZIONI.find(l => l.id === id);
export { LEZIONI };
if (process.argv[1] === import.meta.filename) {
  const l = lezione(process.argv[2]);
  if (!l) { console.error('Lezioni: ' + LEZIONI.map(x => x.id).join(' ')); process.exit(1); }
  console.log(`# ${l.id} ${l.titolo}\n\n## OVERVIEW\n${testo(l.parti[0].html)}\n\n## SEZIONI (regole)`);
  for (const p of l.parti.slice(1)) for (const g of p.gruppi) {
    console.log(`\n### parte "${p.id}" gruppo "${g.id}": ${g.titolo}${g.intro ? '\n' + testo(g.intro) : ''}`);
    for (const s of g.sezioni || []) console.log(`\n[${s.id}] ${s.n} ${s.titolo}\n${testo(s.html)}`);
  }
  console.log('\n## ESERCIZI (gruppi) e frasi semplici candidate');
  for (const b of l.blocchi) for (const g of b.gruppi) {
    const c = g.frasi.filter(semplice);
    console.log(`\n### [${g.id}] ${g.n} ${g.titolo} (${g.tipo}, ${g.frasi.length} frasi, ${c.length} semplici)\n${g.istruzioni || ''}${g.testi && g.testi.length ? '\n(ha un testo o un elenco di parole d\'appoggio)' : ''}`);
    for (const f of c) console.log(`${f.id} | ${fraseLetta(f)} | = ${f.chiavi[0].join(' / ')}${f.perche ? ' | why: ' + f.perche : ''}`);
  }
}
