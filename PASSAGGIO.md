# Passaggio: nuova identità e nuovo uso di eng ("Linea")

Appunti per riprendere il lavoro in un'altra conversazione. Qui c'è tutto quello che è stato deciso e fatto; il passo successivo è costruire l'app vera.

## 1. Rami

| Ramo | Contenuto | Stato |
|---|---|---|
| `main` | app 0.3.0 | pubblicata su eng.nautargo.com |
| `claude/disegni-colori-0.3.1` | correzione dei disegni neri (0.3.1), con prova nuova | inviato, non unito in main: l'unione è ancora da decidere |
| `claude/linea-bozza` | il ramo sopra, più `bozza/` e questo file | inviato: è il ramo da cui ripartire |

Per ripartire basta `claude/linea-bozza`: contiene già la correzione 0.3.1.

## 2. Cosa è stato fatto

1. Correzione 0.3.1: cinque disegni (A03, A05, A09-10, A16, A17) usavano nomi di colore non definiti (`--fg`, `--surface`, `--head`, `--sig-bg`, `--w1`, `--w2`) e uscivano neri. Ora in `src/15-eng.css` rimandano ai ruoli dei temi. Prova "disegni" in `prove/eng-motore.test.mjs`. Batteria completa passata (446 prove).
2. L'artifact "eng" (copia dell'app su claude.ai) ha già la stessa correzione di stile; lì resta scritto 0.3.0.
3. Tela con tre identità a confronto (A Marker, B Linea, C Segnale): artifact "eng - tre identità e nuovo uso". Scelta: D, cioè struttura di B con il testo di A.
4. Bozza funzionante per una sola lezione (Articles): artifact "eng - bozza Linea", sorgenti in `bozza/`.

## 3. Decisioni prese

1. Identità "Linea": tutto sta su una linea a fermate (piano del giorno, lezioni, regole, striscia della sessione, decisione che si biforca). L'inglese è in serif, segnato con tre evidenziatori (articolo o parola segnale, nome o indizio, verbo). Interfaccia in sans stretto maiuscolo per i titoli, mono per numeri e formule. Tema chiaro e scuro. I colori e i caratteri sono in testa a `bozza/stile.css`.
2. Today al posto di Progress: Read, Practise, e Review come diramazione facoltativa; un solo pulsante principale.
3. Lezioni rinumerate da 1 a 17 senza buchi (Articles è la 15). Solo a vista: i codici interni (A01, A09-10, A17...) restano, perché l'identità di una frase è la sua posizione e gli esiti salvati non devono spostarsi.
4. Due linee: Grammar (17 fermate) ed Exam (IELTS). Exam è un capitolo intero ancora da riempire: la sua struttura è da definire con il materiale.
5. Ripasso: mai programmato, nessuna scadenza, nessun "torna domani". È una proposta ("if you like"). Mescola le frasi sbagliate (al massimo 8) con qualche frase giusta, sempre in minoranza (circa una ogni tre, da 1 a 3), senza dire quali sono quali.
6. "Try 2 sentences" dopo ogni regola, su frasi semplici (corte, un solo spazio, diverse dagli esempi della regola). Completarle segna la regola come letta.
7. Decide: l'albero diventa due domande da toccare, in verticale. Nel feedback il percorso si mostra solo dove l'albero vale davvero (non per suoni, frasi fatte, luoghi).
8. Feedback: indizio segnato nella frase, perché, rimando alla regola quando si conosce.
9. Schermo largo (da 900 px): sezioni a sinistra, in Study la prova accanto alla regola.
10. Materiale originario: va integrato tutto. Si può spostare, unire o ridistribuire, ma sempre dentro la stessa lezione.
11. Parole, suoni e simili: stessa logica dell'app di partenza (elenco Words con ricerca e filtro, suoni britannico e americano, verbi irregolari, parole toccabili nei testi con la loro scheda, parte "Words and sounds" in coda alla teoria).

## 4. Cosa c'è nella bozza e cosa manca

1. C'è: Today, Study (sintesi a regole, Decide, Try, regola completa apribile, punti chiave), Practice (10 frasi, ripasso misto, esercizi interi), sessione con striscia e fine.
2. Manca rispetto all'app: le altre 16 lezioni, le parti "In depth" e "Words and sounds", Words, parole toccabili, sincronizzazione Dropbox, impostazioni, guida, schermata di avvio, aggiornamento, service worker.
3. La bozza non segue le regole della dotazione (ruoli e prova dei contrasti, niente dalla rete: carica i caratteri da Google Fonts). Nell'app vera i caratteri vanno incorporati come oggi e i colori dichiarati nei due blocchi dei temi, con le coppie in `prove/contrasti.test.mjs`.
4. `bozza/lezione.js` è ricavato da `dati/lezioni.js` (lezione A17 e i 17 titoli). `bozza/prova-a-schermo.mjs` è il giro di prova usato (vuole la bozza servita in locale e il percorso di Playwright).

## 5. Dati che servono per l'app vera

1. Aggancio fra frase e sezione di teoria: oggi non esiste (README, "cose non ancora fatte", punto 5). Nella bozza è una tabella a mano in `bozza/app.js` (`PROVE`): regola, due frasi, indizio, percorso. Va portato nel generatore o in un file come `tools/parole.json`, per tutte le lezioni.
2. Frasi semplici per Try: in Articles 4 regole su 16 non ne hanno (2.2.4, 2.2.5, 2.4.2, 2.4.4) e la 2.4.1 ne ha una. Serve un criterio per le lezioni senza frasi adatte.
3. Alberi di decisione come dati (domande ed esiti), non come disegno: oggi sono SVG dentro l'HTML della teoria.
4. Le spiegazioni "Why" ci sono solo per A16, A17, A18, A20.
5. I tasti delle risposte (a, an, the, Ø) valgono dove l'insieme delle risposte è chiuso; altrove si scrive.

## 6. Punti aperti

1. Unione di `claude/disegni-colori-0.3.1` in main.
2. Struttura del capitolo Exam: prove, tipi di esercizio, fermate della linea.
3. Tasti delle risposte: tenerli, solo scrittura, oppure tasti sul telefono e scrittura su schermo largo.
4. Marchio: nella bozza è la parola con la linea che arriva alla fermata; le icone dell'app sono ancora quelle provvisorie.
5. Tema scuro degli evidenziatori: nella bozza sono campiture scure con testo chiaro, da rivedere a schermo.
