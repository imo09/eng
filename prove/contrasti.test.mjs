// Prova dei contrasti (Regola R6): legge i colori dai due blocchi dei temi in src/10-stile.css e misura le coppie dichiarate qui sotto.
// Soglie: 4,50 per i testi, 3,00 per segni e contorni dei controlli. Zero coppie sotto soglia, in tutti e due i temi.
// Chi cambia un colore o usa un ruolo su un fondo nuovo aggiorna questo elenco e rifà la prova.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leggi } from './carica.mjs';

const TESTO = 4.5, SEGNO = 3;
const PIANI = ['fondo', 'carta', 'rialzo'];
const COPPIE = [
  // [ruolo, fondo su cui sta, soglia]
  ...PIANI.map(p => ['testo', p, TESTO]),
  ...PIANI.map(p => ['testo-2', p, TESTO]),
  ...PIANI.map(p => ['accento-testo', p, TESTO]),   // rimandi, pulsanti senza bordo, contorno dei controlli pieni d'accento
  ...PIANI.map(p => ['ok', p, TESTO]),
  ...PIANI.map(p => ['no', p, TESTO]),
  ['su-accento', 'accento', TESTO],                 // pulsante principale, segmento scelto, pallino dell'interruttore acceso
  ...PIANI.map(p => ['contorno', p, SEGNO]),        // bordi di pulsanti, caselle, segmenti, interruttore; pallino spento
  // eng, identità Linea: l'inchiostro sopra i tre evidenziatori
  ...['ev-articolo', 'ev-nome', 'ev-verbo'].map(f => ['testo', f, TESTO]),
  // il marchio: il tratto in inchiostro sulla sua fascia (ambra nel chiaro, rosso da evidenziatore nello scuro). La fascia è una campitura, come gli evidenziatori: non ha una soglia sul fondo
  ['testo', 'marchio-fascia', TESTO],
  // i segni sulla linea (anelli e tratti di leggere, esercitarsi, ripassare): mai testo, quindi soglia dei segni, sui piani dove stanno
  ...['blu', 'verde', 'arancio'].flatMap(s => ['fondo', 'carta'].map(p => [s, p, SEGNO])),
  // i colori scritti nei disegni delle lezioni e i suggerimenti fra parentesi nelle frasi
  ...PIANI.map(p => ['aus', p, TESTO]),
  ...PIANI.map(p => ['verbo', p, TESTO]),
  ...PIANI.map(p => ['segnale', p, TESTO]),
  ['segnale', 'segnale-fondo', TESTO],
  ...['tinta', 'ok-fondo', 'no-fondo', 'segnale-fondo'].map(f => ['testo', f, TESTO]),
  ['testo-2', 'tinta', TESTO], ['accento-testo', 'tinta', TESTO], ['ok', 'ok-fondo', TESTO], ['no', 'no-fondo', TESTO]
];

const CSS = leggi('src/10-stile.css');
const blocco = selettore => {
  const inizio = CSS.indexOf(selettore + ' {');
  assert.ok(inizio >= 0, 'in 10-stile.css manca il blocco ' + selettore);
  return CSS.slice(inizio, CSS.indexOf('}', inizio));
};
const ruoli = selettore => Object.fromEntries([...blocco(selettore).matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const TEMI = { chiaro: ruoli(':root'), scuro: ruoli(':root[data-tema="scuro"]') };

const luce = esa => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(esa.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrasto = (a, b) => { const [chiaro, scuro] = [luce(a), luce(b)].sort((x, y) => y - x); return (chiaro + 0.05) / (scuro + 0.05); };
const it = n => n.toFixed(2).replace('.', ',');

test('i due temi hanno gli stessi ruoli, scritti come colori pieni', () => {
  assert.deepEqual(Object.keys(TEMI.chiaro).sort(), Object.keys(TEMI.scuro).sort());
  // un ruolo che rimanda a un'altra variabile sfugge alla misura (errore E3): ogni ruolo è un colore scritto per esteso
  for (const [tema, r] of Object.entries(TEMI)) for (const [nome, valore] of Object.entries(r)) assert.match(valore, /^#[0-9A-Fa-f]{6}$/, `${tema} --${nome}: ${valore}`);
});

test('ogni variabile usata nello stile è un ruolo dichiarato, e fuori dai temi non ci sono colori scritti a mano', () => {
  for (const m of CSS.matchAll(/var\(--([\w-]+)/g)) assert.ok(m[1] in TEMI.chiaro, 'ruolo non dichiarato: --' + m[1]);
  const fuori = CSS.replace(blocco(':root'), '').replace(blocco(':root[data-tema="scuro"]'), '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal(fuori.match(/#[0-9A-Fa-f]{3,8}\b/), null);
  // Un colore scritto con il nome (silver), con rgb() o reso tenue con la trasparenza sfuggirebbe alla misura.
  // Nelle proprietà che colorano si ammettono solo i ruoli, poche parole che non sono colori e le due ombre nere dichiarate qui.
  const OMBRE = ['rgb(0 0 0 / .2)', 'rgb(10 22 32 / .55)'];   // ombra di riquadri e avvisi, velo dietro la finestra
  const PAROLE = /^(none|transparent|currentColor|inherit|solid|dashed|inset|0|-?[\d.]+(px|%)?)$/;
  const guasti = [];
  for (const m of fuori.matchAll(/(?:^|[;{\s])(color|background|background-color|border(?:-\w+)*|outline|fill|stroke|box-shadow|caret-color|text-decoration(?:-color)?|accent-color)\s*:\s*([^;}]+)/g)) {
    let valore = m[2].replace(/var\(--[\w-]+\)/g, '').trim();
    for (const ombra of OMBRE) valore = valore.replace(ombra, '');
    if (/^border-(radius|width|style|collapse)/.test(m[1]) || m[1] === 'text-decoration' && /^(none|underline)$/.test(valore)) continue;
    for (const parola of valore.split(/[\s,]+/).filter(Boolean)) if (!PAROLE.test(parola)) guasti.push(`${m[1]}: ${m[2].trim()}`);
  }
  assert.deepEqual(guasti, [], 'colori scritti fuori dai ruoli');
  // trasparenze: solo tutto o niente (dissolvenze e segnaposto), mai un testo attenuato; nessun filtro sui colori
  for (const m of fuori.matchAll(/opacity\s*:\s*([^;}]+)/g)) assert.match(m[1].trim(), /^[01]$/, 'opacity: ' + m[1]);
  assert.equal(/[^-]filter\s*:|mix-blend-mode/.test(fuori), false, 'niente filtri');
});

test('il marchio ha un ruolo suo per la fascia: non prende il colore di un evidenziatore dei testi', () => {
  assert.match(CSS, /\.fascia \{ fill: var\(--marchio-fascia\); \}/);
  assert.match(CSS, /\.tratto \{[^}]*stroke: var\(--testo\)/);
  for (const tema of Object.values(TEMI)) for (const ev of ['ev-articolo', 'ev-nome', 'ev-verbo']) assert.ok(tema[ev], ev);
  assert.equal(TEMI.chiaro['marchio-fascia'], TEMI.chiaro['ev-articolo'], 'nel tema chiaro la fascia resta ambra');
  assert.notEqual(TEMI.scuro['marchio-fascia'], TEMI.scuro['ev-articolo'], 'nel tema scuro la fascia non è il bruno dell\'evidenziatore');
  // rosso: il canale rosso domina nettamente gli altri due
  const [r, g, b] = [1, 3, 5].map(i => parseInt(TEMI.scuro['marchio-fascia'].slice(i, i + 2), 16));
  assert.ok(r > 150 && r > 2.5 * g && r > 2.5 * b, 'fascia scura rossa: ' + TEMI.scuro['marchio-fascia']);
});

test('i colori che il browser metterebbe di suo sono ruoli del tema: il segnaposto dei campi', () => {
  // senza questa regola il segnaposto prende un grigio del browser, che nel tema scuro scende sotto soglia e sfugge alla misura
  const regola = CSS.match(/\.casella::placeholder \{([^}]*)\}/);
  assert.ok(regola, 'manca la regola .casella::placeholder');
  assert.match(regola[1], /color:\s*var\(--testo-2\)/);
  assert.match(regola[1], /opacity:\s*1/);
  assert.ok(COPPIE.some(([ruolo, fondo, soglia]) => ruolo === 'testo-2' && fondo === 'rialzo' && soglia === TESTO), 'la coppia segnaposto su casella è fra quelle misurate');
});

test('lo stile di eng usa solo ruoli dei temi: nessun colore scritto a mano, ogni variabile è un ruolo o un nome definito lì con un ruolo', () => {
  const eng = leggi('src/15-eng.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal(eng.match(/#[0-9A-Fa-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|color-mix)\(/), null, 'colore scritto a mano');
  const locali = new Map([...eng.matchAll(/(--[\w-]+):\s*([^;}]+)/g)].map(m => [m[1].slice(2), m[2].trim()]));
  for (const [nome, valore] of locali) assert.match(valore, /^var\(--[\w-]+\)$/, `--${nome} deve rimandare a un ruolo`);
  for (const m of eng.matchAll(/var\(--([\w-]+)/g)) assert.ok(m[1] in TEMI.chiaro || locali.has(m[1]), 'ruolo non dichiarato: --' + m[1]);
  for (const [, valore] of locali) assert.ok(valore.slice(6, -1) in TEMI.chiaro, valore);
  for (const m of eng.matchAll(/opacity\s*:\s*([^;}]+)/g)) assert.match(m[1].trim(), /^[01]$/, 'opacity: ' + m[1]);
  assert.equal(/[^-]filter\s*:|mix-blend-mode/.test(eng), false, 'niente filtri');
});

for (const [tema, r] of Object.entries(TEMI)) test(`contrasti del tema ${tema}: ${COPPIE.length} coppie`, t => {
  const sotto = [];
  for (const [ruolo, fondo, soglia] of COPPIE) {
    assert.ok(r[ruolo] && r[fondo], `ruolo mancante: ${ruolo} o ${fondo}`);
    const c = contrasto(r[ruolo], r[fondo]);
    const riga = `${ruolo} ${r[ruolo]} su ${fondo} ${r[fondo]}: ${it(c)} (soglia ${it(soglia)})`;
    t.diagnostic(riga);
    if (c < soglia) sotto.push(riga);
  }
  assert.deepEqual(sotto, [], sotto.length + ' coppie sotto soglia');
});
