# eng

Teoria, parole ed esercizi di inglese dalle lezioni della cartella ENG: si studia la regola e si scrive la risposta nei campi, sul telefono e sul tablet.

Dalla versione 0.4.0 l'app ha l'identità e l'uso "Linea": tutto sta su una linea a fermate, l'inglese è in serif segnato con tre evidenziatori. La 0.4.1 aggiunge la vista Tenses, mette l'inglese britannico come riferimento dichiarato, rifà l'animazione del marchio e stringe l'elenco delle regole in Study. Stato, decisioni e cose da fare sono in `PASSAGGIO.md`.

Nata dal guscio di fabbrica 0.5 (guscio 0.1.0). Il numero di versione sta solo in `versione.json`.

## Cosa c'è

| Pezzo | File o cartella | Note |
|---|---|---|
| App pronta | `index.html`, `sw.js`, `manifest.webmanifest`, `icone/` | nessuna dipendenza; circa 2,9 MB, che dopo la prima apertura restano sul dispositivo |
| Sorgenti | `src/` | dotazione del guscio più `15-eng.css`, `25-motore.js`, `58-parole.js`, `60-schermate.js` (Today, Study, Words, Practice), `62-tempi.js` (Tenses), `65-frasi.js` (frasi, esercizi, sessioni), `77-dropbox.js` |
| Caratteri | `font/` | Barlow, Barlow Condensed, IBM Plex Mono, Newsreader (sottoinsieme latin, licenza OFL): la build li mette nella pagina |
| Marchio e icone | `icone/` | `marchio.svg` è il marchio (una fascia di evidenziatore e la parola scritta con un tratto solo); lo stesso disegno sta in `src/00-pagina.html`, con i colori presi dai ruoli |
| Contenuti | `dati/lezioni.js` | lezioni, parole e verbi; generato, non si modifica a mano |
| Tempi verbali | `dati/tempi.js` | i dodici tempi della vista Tenses, con il loro passivo: scritto una volta dalla scheda "All Tenses Timeline" di Drive, si aggiorna a mano (vedi sotto) |
| Fonti | `fonti/` | non sono nella repo (vedi sotto): le lezioni come sono su Drive, con il codice della cartella come nome: `A16.html` (file unico) oppure `A01.html` e `A01-ex.html` (due file) |
| Generatore | `tools/` | `rendi.mjs` apre le fonti in un browser, `build_data.py` ne ricava i contenuti, `parole.json` dice quali parole unire e quali forme collegare |
| Try, Decide, rimandi | `tools/prove/` | un file per lezione (`A17.json`): le frasi semplici di ogni regola con il loro indizio, la regola di ogni esercizio, l'albero di decisione. `estrai-lezione.mjs` aiuta a compilarli, `controlla-prove.mjs` li controlla, la build li unisce nella costante `PROVE` |
| Prove | `prove/` | dotazione comune, motore di eng, schermate di eng |

Lezioni presenti: A01-A13, A15-A18, A20 (A09 e A10 insieme). Sono 17 file di teoria e 4335 frasi. A14 e A19 non hanno ancora materiale.

## Le fonti

`fonti/` è esclusa dalla repo: contiene le schede originali, che restano su Drive nella cartella ENG/Grammar. Per costruire e provare l'app non serve, basta `dati/lezioni.js`; serve solo per aggiungere o aggiornare una lezione. Accanto agli HTML va il file `nomi-da-togliere.txt`: un nome per riga, le note di lavorazione che lo contengono non entrano nei dati.

## Aggiungere o aggiornare una lezione

1. Copiare i suoi HTML in `fonti/`, con il codice della cartella come nome.
2. `node tools/rendi.mjs`, poi `python3 tools/build_data.py --chiavi` (serve beautifulsoup4): in fondo c'è l'elenco delle chiavi con varianti, da rileggere.
3. Aggiornare o scrivere `tools/prove/<codice>.json` (`node tools/estrai-lezione.mjs A17` stampa regole e frasi candidate; `node tools/controlla-prove.mjs` dice che cosa non torna). Senza questo file la lezione funziona lo stesso, senza Try, Decide e rimandi.
4. Alzare la versione in `versione.json`, poi `node build.mjs`: la build si ferma se il controllo di `tools/prove/` trova guasti.
5. `node prove/tutte.mjs` (con `--veloci` salta le prove a schermo; con `SOLO=390-chiaro` fa un giro solo).
6. Unire nel ramo `main`: l'indirizzo del sito è in `CNAME`.

Le parole nuove entrano da sole in Words e diventano toccabili nei testi. Se una è la variante di un'altra (britannico e americano, singolare e plurale, nome e verbo) o se il suo nome compare nei testi con altri significati, le si aggiunge una riga in `tools/parole.json`. In fondo al generatore c'è l'elenco delle voci mai trovate nei testi.

## Aggiornare i tempi verbali (Tenses)

`dati/tempi.js` non è generato: è la costante `TEMPI`, scritta una volta partendo dalla scheda "Copia di All Tenses Timeline.html" della cartella ENG su Drive (quella con il passivo), che si tiene in `fonti/tempi/tenses-timeline.html` (in una sottocartella, perché il generatore legge come lezioni gli HTML che stanno direttamente in `fonti/`). I testi sono quelli della scheda, parola per parola; l'aspetto no, è ridisegnato con l'identità dell'app in `src/62-tempi.js` e `src/15-eng.css`.

1. Per cambiare un esempio, un uso o una nota si corregge `dati/tempi.js` a mano (negli esempi `a` è l'ausiliare, `v` il verbo, `s` la parola segnale), tenendo allineata la scheda su Drive.
2. `disegno` descrive la linea del tempo di un uso con gli stessi nomi della scheda (`x`, `wave`, `bar`, `arrow`, `ref`, `brace`, `dotted`, `tag`); il passivo riusa i disegni dell'attivo, perché ha gli stessi usi nello stesso ordine.
3. `regola` è la sezione delle lezioni che spiega quel tempo (A01, A02, A03; A05 per il passivo): il rimando compare solo se la sezione esiste, e una prova in `prove/eng-motore.test.mjs` lo controlla.

## Accendere la sincronizzazione

Accesa dalla 0.5.0: la chiave è in `versione.json`. L'icona con le due frecce in barra (`iconaCiclo`, `statoCiclo`, `toccaCiclo`) dice lo stato, con un tocco fa un giro e un avviso ne dice l'esito; all'apertura l'esito del primo giro si dice una volta. I passi qui sotto servono solo per rifare la chiave.

1. Nella console sviluppatori di Dropbox: Create app, Scoped access, App folder.
2. Permissions: `files.content.read` e `files.content.write`, poi salvare.
3. Settings, OAuth 2, Redirect URIs: l'indirizzo esatto dell'app, barra finale compresa (`https://eng.nautargo.com/`). Lasciare attivo Allow public clients.
4. Copiare la App key (non il secret) in `versione.json`, voce `dropbox`; alzare la versione, `node build.mjs`, prove, unione.

La chiave è pubblica per natura. Vuota, la sincronizzazione è spenta e la regola di sicurezza della pagina non apre la rete.

L'identità di una frase è la sua posizione (lezione, blocco, esercizio, posto): inserire una frase in mezzo a un esercizio già svolto sposta gli esiti di quelle dopo. Le frasi nuove vanno in fondo. Una lezione nuova va aggiunta in fondo a `LEZIONI` oppure al suo posto: i numeri da 1 a 17 che si vedono nell'app sono solo la posizione nell'elenco, gli esiti restano legati ai codici (A01, A09-10, A17).

## Com'è fatta

1. Identità "Linea": il piano del giorno, le lezioni, le regole, la striscia di una sessione e la decisione di Decide sono fermate su una linea. Titoli in Barlow Condensed maiuscolo, testo in Barlow, numeri e formule in IBM Plex Mono, inglese in Newsreader. Tre evidenziatori segnano l'inglese: articolo o parola segnale (classe `s`), nome o indizio (`a`), verbo (`v`); la parola chiave (`kw`) è sottolineata. Ogni lezione ha la sua legenda. Tema chiaro e scuro: nello scuro gli evidenziatori sono campiture scure sotto il testo chiaro.
2. Colori: solo ruoli, dichiarati nei due blocchi dei temi di `src/10-stile.css`; le coppie di contrasto sono in `prove/contrasti.test.mjs`, che controlla anche `15-eng.css`. Il marchio ha un ruolo suo per la fascia (`--marchio-fascia`: ambra nel tema chiaro, rosso da evidenziatore nel tema scuro) e prende il tratto dal testo: segue il tema, e nel tema scuro la parola chiara sta su una fascia rossa (contrasto 4,78). Gli evidenziatori dei testi non c'entrano.
3. Sezioni: Today, Study, Practice. In basso sul telefono; da 900 px a sinistra, con il marchio sopra. Sul telefono il marchio sta nella testata di Today.
4. Lezioni numerate da 1 a 17 solo a vista, nell'ordine di `LEZIONI` (Articles è la 15). Codici interni, identità delle frasi, chiavi di archivio e forma dei dati sono quelli della 0.3: gli esiti già salvati sul dispositivo e su Dropbox valgono come prima.
5. Today: il piano per una lezione (Read, Practise, e Review come diramazione facoltativa), un solo pulsante principale che porta al passo successivo (la prima regola non letta, poi le dieci frasi), e le due linee. Grammar ha 17 fermate, tutte apribili; Exam (IELTS) è ancora vuota. La lezione di oggi è l'ultima aperta o scelta (`imp.lezione`), altrimenti la prima non finita; toccare una fermata la cambia.
6. Study: in testa la sintesi ("In short", la parte overview, che si può chiudere); poi le regole, una fermata per ogni sezione della teoria, nei gruppi e nelle parti della teoria. Le parti dopo la prima ("In depth", "Further study", "Reporting verbs", "Words and sounds") stanno in coda con tutto il loro materiale. Ogni regola ha numero, titolo, la regola completa apribile e l'anello che dice se è letta. Dove la sintesi rimanda alle sezioni (A16 e A17) ogni riga diventa la forma ricca della sua regola (domanda, formula, esempi); altrove la forma è sobria (numero, titolo, prima frase). Chiusa, una regola è una riga: titolo a sinistra, a destra i due comandi piccoli ("Try 2" e "Rule", bersagli da 44 px con dentro una pillola da 32; il nome intero, "Try 2 sentences" e "Full rule", resta per chi ascolta); la prova e la regola completa si aprono sotto. I titoletti dei casi e le domande della sintesi (classe `k`) sono in inchiostro pieno, a 18 px, staccati da un filo: sotto il titolo della regola, sopra formule ed esempi.
7. Try: dopo ogni regola che ha frasi semplici in `tools/prove/`, "Try N sentences". Completarle (anche chiedendo la chiave) segna la regola come letta; una regola senza frasi si segna a mano toccando l'anello. Da 900 px la prova sta accanto alla regola.
8. Decide: dove `tools/prove/` ha un albero, le sue domande si toccano una dopo l'altra fino all'esito, con l'esempio. È generico: lo guidano i dati.
9. Words, da Study: ogni parola una volta sola, con suoni (britannico, americano, forme deboli) e significati insieme, più i verbi irregolari; ricerca e filtro per lezione. L'app segue l'inglese britannico: il suono britannico esce sempre per primo (lo garantisce `58-parole.js`, qualunque sia l'ordine dei dati), un suono senza etichetta è britannico, e un'altra varietà porta sempre la sua etichetta, piena per farsi vedere ("American"); grafie e parole americane sono dette nelle note e nelle descrizioni delle voci. Lo dicono la riga "British English" in testa a Words e la voce della Guida. Nella correzione -ise e -ize valgono tutte e due; le chiavi non cambiano. Nelle lezioni e negli esercizi le stesse parole sono sottolineate a puntini e aprono la loro scheda (la prima volta in ogni brano; non quelle troppo comuni, come it, the, have).
10. Practice, per lezione: "10 sentences" (prima quelle mai provate), il ripasso, gli esercizi interi con gli stessi gruppi della scheda; "Mixed session" con filtri che si aprono uno alla volta (nessuna scelta = tutto).
11. Sessioni (dieci frasi, ripasso, mista): una frase alla volta a ogni larghezza, con la striscia delle fermate (una barra oltre le dodici frasi) e la schermata di fine. Esercizi interi: una frase alla volta sul telefono; da 700 px tutto il gruppo; da 900 px anche l'elenco dei gruppi a lato.
12. Ripasso: mai programmato, nessuna scadenza, una proposta ("if you like"). Prende al massimo 8 frasi da rivedere e ci mescola qualche frase giusta, sempre in minoranza (circa una ogni tre, da 1 a 3), della stessa lezione se ce ne sono, senza dire quali. Da rivedere: ultima risposta sbagliata, chiave chiesta, oppure segno "To review". Si esce con la risposta giusta; il segno si toglie con una risposta giusta in ripasso o a mano.
13. Tipi di frase: `gap` (campi nella frase), `keyword` (campo lungo), `rewrite` (area di testo), `short` (una parola o la lettera dell'abbinamento). Una frase con doppia chiave ha in più un'area facoltativa. Tasti delle risposte solo dove l'insieme è chiuso: a / an / the / Ø negli spazi che vogliono un articolo, e le scelte scritte nella frase per il tipo `short`; altrove si scrive.
14. Correzione (`25-motore.js`, la stessa della 0.3): non contano maiuscole, punteggiatura, contrazioni, -ise / -ize; valgono le varianti della chiave; "-" dove non serve nessuna parola. La riscrittura diversa dalla chiave si confronta e decide chi studia. "Mark as right" corregge a mano un "Not quite".
15. Feedback: l'indizio segnato nella frase (per le frasi di `tools/prove/`), il perché (dove la lezione lo ha), il percorso nell'albero solo per le frasi che lo hanno, il rimando alla regola quando si conosce (dalla tabella delle regole, oppure da quella degli esercizi per il gruppo della frase).
16. Sotto i 640 px le tabelle con una colonna di esempi (e quella delle pronunce) diventano schede a colonna unica; le altre scorrono di lato.
17. Dati sul dispositivo: `esiti`, `segni`, `letti`, ogni voce con il suo momento; l'unione di due copie tiene la voce più recente. Nessun dato nuovo rispetto alla 0.3 (la preferenza `lettura` resta nei dati ma non si usa più).
18. Sincronizzazione (`77-dropbox.js`): un file, `eng-dati.json`, nella cartella dell'app su Dropbox. Scarica, unisce, carica solo se serve; se un altro dispositivo ha scritto nel frattempo riscarica e riunisce; un file che non si legge non si sovrascrive. Le preferenze restano di ogni dispositivo. Il collegamento sta fuori dai dati esportabili.
19. Schermata di avvio: prima la parola si scrive da sola, dalla e alla coda della g, poi la fascia di evidenziatore le passa dietro da sinistra; tutto in poco meno di 1,2 secondi. Prima che la scrittura cominci non si vede nulla: il tratto parte nascosto e con il trattino tutto fuori dal tracciato (in unità vere del disegno, senza `pathLength`), così non compare nessun punto. Con "riduci movimento" il marchio è fermo.
20. Tenses (`#tenses`, `62-tempi.js`, dati in `dati/tempi.js`): i dodici tempi verbali, attivi e passivi, in una vista di consultazione della parte Grammar. Si apre da ogni schermata con l'icona della linea del tempo nella testata, accanto all'ingranaggio, e da Today sotto la linea Grammar; Indietro riporta dov'eri. Ogni tempo ha forma, usi con la loro linea del tempo ed esempi, parole segnale; "Active / Passive" cambia forma, formula, esempi e nota. Stretta: un tempo alla volta (Past, Present, Future, oppure All), i quattro aspetti come fermate di una linea. Da 1100 px, con All: la griglia tempi per aspetti. "Rule" porta alla regola di quel tempo nelle lezioni (A01, A02, A03, A05), dove c'è.

## Scelte fatte costruendo la 0.4.0 (dove `PASSAGGIO.md` non decide)

1. La linea Grammar va a capo come una riga di testo (6 fermate per riga sul telefono, 9 da 480 px, tutte e 17 da 900 px): così ogni fermata resta un bersaglio di 44 px.
2. Decide mostra il percorso fatto e la domanda a cui si è arrivati, non tutto l'albero insieme: regge anche gli alberi a sei domande e quelli che si biforcano davvero.
3. Arrivando su una regola (da Today, da un rimando del feedback, da un rimando interno della teoria) la regola è già aperta per intero.
4. Anche Try registra gli esiti delle sue frasi, come ogni altra risposta.
5. Il ripasso pesca in tutte le lezioni, come nella 0.3; le frasi giuste vengono prima dalle lezioni delle frasi da rivedere.
6. Il perché si mostra sempre dopo la correzione, anche con la risposta giusta (nella 0.3 era dietro il pulsante "Why").
7. Una frase `short` con due scelte insieme (chiave composta) e gli spazi il cui solo valore è "-" (preposizioni) non hanno tasti: si scrive.
8. In una sessione di dieci frasi entrano tutte le frasi della lezione, anche quelle dei testi continui: istruzioni e testi d'appoggio del loro esercizio le accompagnano.
9. Nella testata il titolo è il nome della sezione (Study, Practice, Words); il titolo della lezione sta nella pagina, in grande.
10. Caratteri: Newsreader senza l'asse della dimensione ottica (82 KB invece di 195).

## Deroghe e cose non ancora fatte

1. P14 (italiano di partenza): l'interfaccia è in inglese, per scelta. I testi attesi nelle prove della dotazione sono stati tradotti; ciò che controllano non è cambiato.
2. Ritocchi alla dotazione: `build.mjs` unisce anche `dati/*.js` e `tools/prove/*.json`; `prove/banco.mjs` copia `dati/` e `tools/`, prova anche 820 x 1180 e cerca Playwright anche in `/opt/node-tools`; `prove/contrasti.test.mjs` ha le coppie dei ruoli nuovi e controlla anche `15-eng.css`; `prove/schermo.test.mjs` guarda il marchio nuovo, la sequenza della sua animazione e i caratteri nuovi; `90-avvio.js` accetta percorsi a tre livelli. B28 (niente dalla rete) ha un'eccezione: Dropbox, solo con la chiave. Le parole toccabili nei testi sono più basse di 44 px, perché seguono la riga.
3. Teoria e prova `composta`: gli schemi larghi e le tabelle senza esempi scorrono di lato dentro il loro riquadro, e la prova li leggerebbe come elementi fuori dallo schermo. Su Study la prova si fa con la sintesi chiusa; per tutte le lezioni, con tutte le regole aperte, un'altra prova controlla larghezza, disegni e tabelle.
4. Linea Exam (IELTS): è un capitolo intero ancora da riempire; struttura, tipi di esercizio e fermate sono da definire con il materiale.
5. Esercizi sui vocaboli: previsti più avanti, i dati ci sono già.
6. Try: non tutte le regole hanno frasi semplici adatte (vedi il conto stampato da `node tools/controlla-prove.mjs`); quelle senza si segnano lette a mano. Gli alberi di Decide ci sono per A01, A02, A03, A07, A08, A17.
7. Spiegazioni "Why": ci sono per 1197 frasi, nelle lezioni che le hanno (A16, A17, A18, A20).
8. Sincronizzazione: provata con un Dropbox finto (`prove/eng-sync-schermo.test.mjs`), non ancora con uno vero. Da provare anche il ritorno da Dropbox nell'app installata su iPhone e iPad.
9. La 0.4.1 è provata in Chromium (Playwright), non ancora su un telefono vero: da guardare lì la schermata di avvio (il punto che compariva all'inizio dell'animazione non si è potuto riprodurre in Chromium: è stato tolto alla radice, ma va visto in Safari), la fascia rossa del marchio e gli evidenziatori del tema scuro.
10. Tenses: quattro passivi (past perfect continuous, present perfect continuous, future continuous, future perfect continuous) non hanno il rimando a una regola, perché le lezioni non li trattano. Le linee del tempo del passivo sono quelle dell'attivo. Le icone in `icone/` restano quelle chiare su carta.
11. British English: le etichette delle varietà riguardano i suoni; parole e grafie di altre varietà sono segnalate a parole nei testi delle voci ("US criticize", "American spelling: honor"), come nelle fonti, non con un'etichetta a parte.
