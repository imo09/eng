// Apre ogni file di fonti/ in un browser e ne salva il contenuto disegnato in fonti/.rese/: alcune lezioni costruiscono
// gli esercizi e le mini timeline con uno script, quindi il testo completo esiste solo a pagina aperta.
// Uso: node tools/rendi.mjs   (serve Playwright; percorsi con PLAYWRIGHT=... e CHROME=... come nelle prove)
import fs from 'node:fs';
import path from 'node:path';
const FONTI = path.join(import.meta.dirname, '..', 'fonti'), RESE = path.join(FONTI, '.rese');
let pw;
for (const dove of [process.env.PLAYWRIGHT, 'playwright', '/opt/npm-tools/node_modules/playwright/index.mjs'].filter(Boolean)) { try { pw = await import(dove); break; } catch (e) { /* il prossimo */ } }
if (!pw) throw new Error('Playwright non trovato: indica il percorso con PLAYWRIGHT=...');
const chrome = process.env.CHROME || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const b = await pw.chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const p = await (await b.newContext()).newPage();
await p.route(/^https?:/, r => r.abort());   // niente dalla rete: i caratteri non servono
fs.rmSync(RESE, { recursive: true, force: true });
fs.mkdirSync(RESE, { recursive: true });
for (const f of fs.readdirSync(FONTI).filter(f => f.endsWith('.html')).sort()) {
  await p.goto('file://' + path.join(FONTI, f));
  const html = await p.evaluate(() => {
    for (const t of document.querySelectorAll('button.tg')) t.replaceWith(...t.childNodes);   // i titoli tornano testo semplice
    for (const s of document.querySelectorAll('script, style, link')) s.remove();
    return document.documentElement.outerHTML;
  });
  fs.writeFileSync(path.join(RESE, f), '<!doctype html>\n' + html);
}
await b.close();
console.log('rese', fs.readdirSync(RESE).length, 'pagine');
