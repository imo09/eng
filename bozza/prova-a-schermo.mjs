// Prova a schermo della bozza: percorre le viste, risponde a qualche frase, salva immagini e raccoglie errori.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
const URL = process.argv[2], OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const b = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {});
const note = [];
for (const [w, h, schema] of [[390, 844, 'light'], [1280, 800, 'dark'], [390, 844, 'dark'], [1280, 800, 'light']]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: schema, deviceScaleFactor: 1, ignoreHTTPSErrors: true });
  const p = await c.newPage();
  p.on('pageerror', e => note.push(`ERR ${w}-${schema}: ${e}`));
  p.on('console', m => { if (m.type() === 'error') note.push(`CONSOLE ${w}-${schema}: ${m.text()}`); });
  const foto = (nome, full = false) => p.screenshot({ path: `${OUT}/${nome}-${w}-${schema}.png`, fullPage: full });
  const tocca = sel => p.click(sel);
  await p.goto(URL, { waitUntil: 'load' });
  await p.waitForTimeout(700);
  note.push(`FONT ${w}-${schema}: ` + await p.evaluate(() => ['Barlow Condensed', 'Barlow', 'Newsreader', 'IBM Plex Mono'].map(f => f + '=' + document.fonts.check('16px "' + f + '"')).join(' ')));
  await foto('1-today', true);
  await tocca('[data-az="fermata"][data-n="9"]');
  note.push(`FERMATA: ` + await p.textContent('.didascalia'));
  await tocca('#sezioni a[data-v="study"]');
  await foto('2-study');
  await tocca('[data-az="decide"][data-q="1"][data-v="no"]');
  await tocca('[data-az="decide"][data-q="2"][data-v="no"]');
  await p.evaluate(() => document.querySelector('.decide').scrollIntoView());
  await foto('3-decide');
  // Try sulla prima regola: una risposta giusta con il tasto, una sbagliata scritta
  await tocca('#riga-A17-a-meaning [data-az="prova"]');
  await p.waitForSelector('#prova');
  await tocca('#prova .tasto[data-t="a"]');
  await p.click('#prova [data-az="verifica"]');
  await p.fill('#prova .spazio', 'the');
  await p.press('#prova .spazio', 'Enter');
  await p.waitForTimeout(150);
  await p.evaluate(() => document.getElementById('riga-A17-a-meaning').scrollIntoView());
  await foto('4-prova');
  note.push(`LETTA: ` + await p.getAttribute('#riga-A17-a-meaning .anello', 'class'));
  await tocca('#riga-A17-no-meals [data-az="piena"]');
  await p.evaluate(() => document.getElementById('riga-A17-no-meals').scrollIntoView());
  await foto('5-piena');
  await foto('5b-study-tutta', true);
  await tocca('#sezioni a[data-v="practice"]');
  await foto('6-practice', true);
  // sessione di 10: sbaglia le prime 3, poi giuste con il tasto della chiave
  await tocca('.passo[data-az="dieci"]');
  for (let i = 0; i < 10; i++) {
    const info = await p.evaluate(() => { const s = stato.sessione, f = INDICE.get(s.frasi[s.i]).f; return { tipo: f.tipo, chiavi: f.chiavi.map(v => v[0]), tasti: !!document.querySelector('.tasti') }; });
    if (info.tipo === 'short') await p.click(`.tasto[data-t="${i < 3 ? (info.chiavi[0] === 'a' ? 'the' : 'a') : info.chiavi[0]}"]`).catch(async () => { await p.click('.tasto'); });
    else { const campi = await p.$$('.spazio'); for (let k = 0; k < campi.length; k++) await campi[k].fill(i < 3 ? 'xx' : info.chiavi[k]); }
    if (i === 0) await foto('7-frase');
    await p.click('.fondo [data-az="verifica"]');
    await p.waitForSelector('#prossima');
    if (i === 0) await foto('8-esito');
    await p.click('#prossima');
  }
  await foto('9-fine');
  await tocca('[data-az="vai"][data-v="today"]');
  note.push(`RIPASSO ${w}: ` + (await p.textContent('.ramo')).replace(/\s+/g, ' '));
  await foto('10-today-dopo', true);
  await tocca('.ramo');
  note.push(`SESSIONE RIPASSO: ` + await p.evaluate(() => JSON.stringify({ n: stato.sessione.frasi.length, sb: stato.sessione.frasi.filter(id => stato.esiti[id] === 0).length })));
  await foto('11-ripasso');
  const largoPag = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (largoPag > 0) note.push(`LARGO ${w}-${schema}: ${largoPag}`);
  await c.close();
}
await b.close();
console.log(note.join('\n'));
