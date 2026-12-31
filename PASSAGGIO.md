# Passaggio: eng 0.4.1, identità "Linea" e marchio nuovo

Appunti per riprendere il lavoro in un'altra conversazione. Com'è fatta l'app sta nel README; qui ci sono lo stato, le decisioni e le cose da fare.

## 0. Novità della 0.6.0

1. Due lezioni nuove: A21 Idioms (199 frasi) e A22 Used to, be used to, get used to (107 frasi, con albero di Decide). Le lezioni a vista sono 19.
2. Parole nuove in `tools/parole.json`: clumsy, log, sieve, glove, love, tell off, get on / get along, used to, lost.
3. `tools/build_data.py`: le parole toccabili non entrano nelle scelte in corsivo (`a / b`), altrimenti i tasti delle risposte non compaiono.
4. `fonti/nomi-da-togliere.txt` non è nella repo: va ricreato accanto alle fonti prima di rigenerare i dati.

## 1. Rami

| Ramo | Contenuto | Stato |
|---|---|---|
| `main` | app 0.4.1 | pubblicata su eng.nautargo.com |
| `claude/disegni-colori-0.3.1` | correzione dei disegni neri (0.3.1) | inviato, non unito: è già dentro il ramo sotto |
| `claude/linea-bozza` | app 0.4.1 con identità Linea e marchio nuovo | inviato e unito in `main` |

## 2. Cosa c'è nella 0.4.1

1. Identità Linea su tutte le 17 lezioni: Today, Study, Practice; linea a fermate; inglese in serif con i tre evidenziatori; tema chiaro e scuro.
2. Marchio: la parola "eng" in corsivo, scritta con un tratto solo, sopra una fascia di evidenziatore inclinata. Sorgente in `icone/marchio.svg`; icone in `icone/`; nell'app sta nella schermata di avvio (la parola si scrive da sola, poi passa la fascia), nella testata di Today e accanto alle sezioni sullo schermo largo. Fascia e tratto prendono i colori dai ruoli: la fascia è ambra nel tema chiaro e rossa nel tema scuro (ruolo `--marchio-fascia`).
3. Today al posto di Progress, lezioni numerate da 1 a 17 solo a vista, due linee (Grammar ed Exam, la seconda vuota).
4. Study: sintesi, regole come fermate, regola completa apribile, "Try" dopo le regole che hanno frasi, Decide dove c'è un albero.
5. Practice: 10 frasi, esercizi interi, sessione mista, ripasso senza scadenze (sbagliate, al massimo 8, più qualche giusta in minoranza).
6. Feedback con indizio segnato, perché, percorso nell'albero e rimando alla regola.
7. Restano Words, suoni, verbi irregolari, parole toccabili, impostazioni, guida, aggiornamento, service worker, sincronizzazione Dropbox. I dati salvati dalla 0.3 valgono ancora.
8. Caratteri incorporati (Barlow, Barlow Condensed, Newsreader, IBM Plex Mono) e colori solo come ruoli, con la prova dei contrasti.
9. Tenses: tutte le forme verbali, attive e passive, con usi, linee del tempo ed esempi. Si apre dall'icona nella testata accanto alle impostazioni e da Today. Dati in `dati/tempi.js`, ricavati dalla scheda "All Tenses Timeline" di Drive (copia in `fonti/tempi/`, fuori dalla repo).
10. British English come riferimento: il britannico è sempre la forma principale, le altre varietà sono etichettate.
11. Study: titoletti dei casi più evidenti; "Try" e "Rule" sulla riga del titolo della regola.

## 3. Dati nuovi

1. `tools/prove/<lezione>.json`: per ogni regola una o due frasi semplici con il loro indizio (`regole`), gli esercizi che allenano una regola sola (`esercizi`), l'albero di Decide dove c'è (`albero`). La build li unisce e si ferma se trovano guasti.
2. `node tools/estrai-lezione.mjs A17` stampa regole e frasi candidate di una lezione; `node tools/controlla-prove.mjs` controlla tutti i file.
3. Criterio per Try: frase con uno spazio solo (o una scelta), corta, che non sia già un esempio della regola. Una regola senza frasi adatte non ha Try e si segna letta a mano.
4. Copertura: 186 regole con frasi (325 frasi). Le lezioni con più riscritture che spazi ne hanno poche (A13: 4 regole, A20: 3, A12: 5).

## 4. Cose da fare per la prossima versione

1. Rivedere gli alberi di Decide di A01, A02, A03, A07, A08: le domande sono ricavate dalla catena "To choose, ask" della sintesi, ma la forma sì / no è una riformulazione. A02 e A03 hanno sei domande.
2. Rivedere a campione gli agganci fra regole e frasi, soprattutto dove la scelta fra due regole vicine è discutibile (A15 2.1 e 2.2, A11 prediction e assumption).
3. Errori trovati nei contenuti, da correggere nelle fonti: A04-11-1-19 ("rained her"), A04-1-2-10 ("motnhs"), A04-3-1-18 e A05-9-1-12 (accordo "have"), A04-1-2-26 (verbo dato e chiave non coerenti), A03-3-1-25 (suggerimento "not have", chiave "haven't eaten"), A03-5-1-14 (manca la chiave "leaves"), A02-2-1-5 (autore sbagliato), A20-2-1-8 (chiave "therefore" dopo una virgola), A07 (stessa frase con chiave "get" in 1-4-16 e "will get" in 2-9-3), A16 "walked ____ the bridge" (manca "across").
4. Più frasi semplici per le lezioni con poca copertura: servono nelle fonti, in fondo agli esercizi.
5. Capitolo Exam (IELTS): struttura, tipi di esercizio, fermate.
6. Provare su telefono e tablet veri (Safari, app installata): schermata di avvio (anche il punto iniziale, tolto ma non riprodotto in Chromium), evidenziatori del tema scuro, ritorno da Dropbox.
7. Chiave Dropbox e prova della sincronizzazione con un Dropbox vero.
8. Tenses: quattro passivi senza rimando a una regola (past perfect continuous, present perfect continuous, future continuous, future perfect continuous), perché le lezioni non li trattano.
9. Marchio: registrare la scelta fra icona chiara (quella di oggi, su carta) e una variante scura; eventuale immagine di anteprima per la condivisione.
10. Esercizi sui vocaboli: i dati ci sono già.

## 5. Decisioni prese (valgono ancora)

1. Ripasso: mai programmato, nessuna scadenza, una proposta.
2. Codici interni delle lezioni e identità delle frasi non cambiano: la numerazione 1-17 è solo a vista.
3. Materiale originario: va integrato tutto, sempre dentro la stessa lezione.
4. Tasti delle risposte solo dove l'insieme è chiuso; altrove si scrive.
5. Nome dell'app: resta "eng".
