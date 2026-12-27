# eng

Teoria, parole ed esercizi di inglese dalle lezioni della cartella ENG: si studia la regola e si scrive la risposta nei campi, sul telefono e sul tablet.

Nata dal guscio di fabbrica 0.5 (guscio 0.1.0). Il numero di versione sta solo in `versione.json`.

## Cosa c'è

| Pezzo | File o cartella | Note |
|---|---|---|
| App pronta | `index.html`, `sw.js`, `manifest.webmanifest`, `icone/` | nessuna dipendenza; circa 2,6 MB, che dopo la prima apertura restano sul dispositivo |
| Sorgenti | `src/` | dotazione del guscio più `15-eng.css`, `25-motore.js`, `58-parole.js`, `60-schermate.js`, `77-dropbox.js` |
| Contenuti | `dati/lezioni.js` | lezioni, parole e verbi; generato, non si modifica a mano |
| Fonti | `fonti/` | non sono nella repo (vedi sotto): le lezioni come sono su Drive, con il codice della cartella come nome: `A16.html` (file unico) oppure `A01.html` e `A01-ex.html` (due file) |
| Generatore | `tools/` | `rendi.mjs` apre le fonti in un browser, `build_data.py` ne ricava i contenuti, `parole.json` dice quali parole unire e quali forme collegare |
| Prove | `prove/` | dotazione comune, motore di eng, schermate di eng |

Lezioni presenti: A01-A13, A15-A18, A20 (A09 e A10 insieme). Sono 17 file di teoria e 4335 frasi. A14 e A19 non hanno ancora materiale.

## Le fonti

`fonti/` è esclusa dalla repo: contiene le schede originali, che restano su Drive nella cartella ENG/Grammar. Per costruire e provare l'app non serve, basta `dati/lezioni.js`; serve solo per aggiungere o aggiornare una lezione. Accanto agli HTML va il file `nomi-da-togliere.txt`: un nome per riga, le note di lavorazione che lo contengono non entrano nei dati.

## Aggiungere o aggiornare una lezione

1. Copiare i suoi HTML in `fonti/`, con il codice della cartella come nome.
2. `node tools/rendi.mjs`, poi `python3 tools/build_data.py --chiavi` (serve beautifulsoup4): in fondo c'è l'elenco delle chiavi con varianti, da rileggere.
3. Alzare la versione in `versione.json`, poi `node build.mjs`.
4. `node prove/tutte.mjs` (con `--veloci` salta le prove a schermo; con `SOLO=390-chiaro` fa un giro solo).
5. Unire nel ramo `main`: l'indirizzo del sito è in `CNAME`.

Le parole nuove entrano da sole in Words e diventano toccabili nei testi. Se una è la variante di un'altra (britannico e americano, singolare e plurale, nome e verbo) o se il suo nome compare nei testi con altri significati, le si aggiunge una riga in `tools/parole.json`. In fondo al generatore c'è l'elenco delle voci mai trovate nei testi.

## Accendere la sincronizzazione

1. Nella console sviluppatori di Dropbox: Create app, Scoped access, App folder.
2. Permissions: `files.content.read` e `files.content.write`, poi salvare.
3. Settings, OAuth 2, Redirect URIs: l'indirizzo esatto dell'app, barra finale compresa (`https://eng.nautargo.com/`). Lasciare attivo Allow public clients.
4. Copiare la App key (non il secret) in `versione.json`, voce `dropbox`; alzare la versione, `node build.mjs`, prove, unione.

La chiave è pubblica per natura. Vuota, la sincronizzazione è spenta e la regola di sicurezza della pagina non apre la rete.

L'identità di una frase è la sua posizione (lezione, blocco, esercizio, posto): inserire una frase in mezzo a un esercizio già svolto sposta gli esiti di quelle dopo. Le frasi nuove vanno in fondo.

## Com'è fatta

1. Sezioni: Progress, Study, Practice. In Progress la scelta fra Grammar e IELTS (IELTS è ancora vuota).
2. Study: menu della lezione; "In short" è il riassunto, "Full" le regole per gruppi chiudibili. In coda alla teoria, prima degli esercizi, la parte "Words and sounds".
3. Words, da Study: ogni parola una volta sola, con suoni (britannico, americano, forme deboli) e significati insieme, più i verbi irregolari; ricerca e filtro per lezione. Nelle lezioni e negli esercizi le stesse parole sono sottolineate a puntini e aprono la loro scheda (la prima volta in ogni brano; non quelle troppo comuni, come it, the, have).
4. Practice: per lezione, con gli stessi gruppi della scheda; "Mixed session" con filtri che si aprono uno alla volta (nessuna scelta = tutto); "Mistakes to review".
5. Telefono: una frase alla volta. Da 700 px: tutto il gruppo di frasi. Da 900 px: anche l'elenco dei gruppi a lato.
6. Sotto i 640 px le tabelle con una colonna di esempi (e quella delle pronunce) diventano schede a colonna unica; le altre scorrono di lato.
7. Tipi di frase: `gap` (campi nella frase), `keyword` (campo lungo), `rewrite` (area di testo), `short` (una parola o la lettera dell'abbinamento). Una frase con doppia chiave ha in più un'area facoltativa.
8. Correzione: non contano maiuscole, punteggiatura, contrazioni, -ise / -ize; valgono le varianti della chiave; "-" dove non serve nessuna parola. La riscrittura diversa dalla chiave si confronta e decide chi studia. "Mark as right" corregge a mano un "Not quite".
9. Errori da rivedere: ultima risposta sbagliata, chiave chiesta, oppure segno "To review". Si esce con la risposta giusta; il segno si toglie con una risposta giusta in ripasso o a mano.
10. Dati sul dispositivo: `esiti`, `segni`, `letti`, ogni voce con il suo momento; l'unione di due copie tiene la voce più recente.
11. Sincronizzazione (`77-dropbox.js`): un file, `eng-dati.json`, nella cartella dell'app su Dropbox. Scarica, unisce, carica solo se serve; se un altro dispositivo ha scritto nel frattempo riscarica e riunisce; un file che non si legge non si sovrascrive. Le preferenze restano di ogni dispositivo. Il collegamento sta fuori dai dati esportabili.
12. Icone e colore: un segno per significato (cerchio vuoto da iniziare, mezzo in corso, spunta fatto), tre toni tenui già dei temi.

## Deroghe e cose non ancora fatte

1. P14 (italiano di partenza): l'interfaccia è in inglese, per scelta. I testi attesi nelle prove della dotazione sono stati tradotti; ciò che controllano non è cambiato.
2. Ritocchi alla dotazione: `build.mjs` unisce anche `dati/*.js`; `prove/banco.mjs` copia `dati/` e prova anche 820 x 1180; `prove/contrasti.test.mjs` ha le coppie dei ruoli nuovi; `90-avvio.js` accetta percorsi a tre livelli. B28 (niente dalla rete) ha un'eccezione: Dropbox, solo con la chiave. Le parole toccabili nei testi sono più basse di 44 px, perché seguono la riga.
3. R4 nella teoria: il testo delle lezioni sta in sezioni chiudibili, dove la prova `composta` lo leggerebbe come didascalia fissa. Su Study si usa solo in "In short"; per tutte le lezioni un'altra prova controlla larghezza, disegni e tabelle.
4. Esercizi sui vocaboli: previsti più avanti, i dati ci sono già.
5. Aggancio fra frase e sezione di teoria: manca il dato, ogni frase andrebbe etichettata.
6. Spiegazioni "Why": ci sono per 1197 frasi, nelle lezioni che le hanno (A16, A17, A18, A20).
7. Sincronizzazione: provata con un Dropbox finto (`prove/eng-sync-schermo.test.mjs`), non ancora con uno vero, perché manca la chiave. Da provare anche il ritorno da Dropbox nell'app installata su iPhone e iPad.
8. Marchio: è ancora il cerchio provvisorio del guscio.
