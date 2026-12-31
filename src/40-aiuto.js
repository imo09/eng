// AIUTO: l'unica fonte di testo per le "i" e per la Guida (Regole R4 e R5, scheda S10).
// Il riquadro della "i" mostra titolo e breve; la Guida mostra la stessa voce per esteso. Scritti una volta sola, non possono divergere.
//
// Ogni voce:
//   titolo      poche parole
//   breve       una o due frasi: è ciò che si legge nel riquadro della "i"
//   serve, come, opzioni, esempio, attenzione     i paragrafi della Guida (B11); si mostrano solo quelli compilati
//
// Per aggiungere una "i" in una schermata si scrive, per esempio, info('tema'). La chiave deve esistere qui, e una prova lo controlla.

const PARAGRAFI = [['serve', 'What it is for'], ['come', 'How it works'], ['opzioni', 'Options'], ['esempio', 'Example'], ['attenzione', 'Please note']];

const AIUTO = {
  // ----- voci dell'app -----
  correzione: {
    titolo: 'How answers are checked',
    breve: 'Capital letters, punctuation, apostrophes, contractions and -ise / -ize do not count. The variants printed in the key are accepted.',
    come: 'Each field is compared with the key of its gap. "doesn\'t" and "does not" are the same answer.',
    opzioni: 'Mark as right: the printed key does not list every possible answer, so a "Not quite" can be changed by hand. Where the answers are a closed set, as with a / an / the, you can tap them instead of typing.',
    esempio: 'Key "As / Since": both "as" and "Since" are right.',
    attenzione: 'Where no word is needed, as with some articles, type a hyphen (-) or tap \u00d8. An empty field counts as wrong.'
  },
  confronto: {
    titolo: 'Rewrites: compare and decide',
    breve: 'When your sentence is not identical to the key, the app shows the two side by side and you decide if yours is right.',
    come: 'Words in your sentence that the key does not have are struck through; words of the key that you missed are in bold.',
    attenzione: 'A different order of the two parts can be right too: that is why the decision is yours.'
  },
  errori: {
    titolo: 'Review',
    breve: 'A proposal, never a deadline. It takes up to 8 of the sentences to review and mixes in a few that you got right, without saying which is which.',
    serve: 'To go back over what you missed, and to check that what you knew is still there.',
    come: 'A sentence waits in Review when the last answer was wrong, when you asked for the key, or when you marked it "To review". It leaves when the last answer is right. A sentence marked "To review" leaves when you get it right in a review, or when you take the mark off.',
    esempio: 'With 6 sentences to review the session has 8: the 6, and 2 that you got right. With 20, it takes 8 of them and 3 right ones.',
    attenzione: 'The right sentences are always fewer than the others: about one in three, from 1 to 3.'
  },
  mista: {
    titolo: 'Mixed session',
    breve: 'Sentences in random order from the lessons and the exercise types that you choose. With no choice, it takes from everything.',
    come: 'Open Lessons or Exercise types and tap what you want; All clears the choice. Lessons have the numbers of the Grammar line, from 1 to 19.'
  },
  oggi: {
    titolo: 'Today and the two lines',
    breve: 'Today is the plan for one lesson: read the next rule, practise 10 sentences, review if you like. Tap a stop on the Grammar line to change lesson.',
    come: 'The lesson of today is the last one you opened or chose; before that, the first one that is not finished. All 19 stops are open, in any order. The big button always takes the next step: the first rule not yet read, then the practice.',
    opzioni: 'A stop is empty when the lesson is to start, half full when it is in progress, full when every rule is read and every sentence is right.',
    attenzione: 'Exam is the second line, for IELTS: its stops arrive with the exam material.'
  },
  regole: {
    titolo: 'Rules, Try and Decide',
    breve: 'In Study each rule is a stop on the line. Try gives one or two simple sentences on that rule; when you complete them the rule is marked as read.',
    come: 'In short, at the top, is the summary of the lesson. Full rule opens the whole rule under its stop. Where a lesson has a decision to make, Decide asks the questions one at a time and the line shows the answer with an example.',
    opzioni: 'Tap the ring of a stop to mark a rule as read, or not read, by hand: it is the only way for the rules that have no sentences to try.',
    attenzione: 'After a sentence the app marks the clue in it, says why where the lesson explains it, and gives the link to its rule when it is known.'
  },
  parole: {
    titolo: 'Words',
    breve: 'All the words, sounds and irregular verbs of the lessons in one list, with search. In lessons and exercises, tap a word with a dotted underline to see its card.',
    come: 'Each word appears once, with its sounds and meanings together, even when more than one lesson has it. The numbers on the right open its lessons. Unless the label says American, sounds are in British English, written in the International Phonetic Alphabet.'
  },
  britannico: {
    titolo: 'British English',
    breve: 'The app follows British English: spelling, words and sounds. What belongs to another variety always carries its label, such as American.',
    come: 'In Words the British sound comes first. A sound with no label is British. A word or a meaning that is mainly British says so in its description, and American spellings are given in the notes.',
    esempio: 'maths: British /m\u00e6\u03b8s/, then American /m\u00e6\u03b8/. honour: the note gives the American spelling, honor.',
    attenzione: 'In the exercises both -ise and -ize are accepted, as in realise and realize.'
  },
  tempi: {
    titolo: 'Tenses timeline',
    breve: 'All twelve tenses in one view: form, uses with a timeline and examples, and signal words. Active and Passive switch the voice.',
    serve: 'To look up a tense at any moment: the icon with the timeline, next to the Settings, opens it from every screen, and Back returns to where you were.',
    come: 'Time chooses Past, Present or Future, or All. On a wide screen All is a grid: time across, aspect down. Rule opens the rule of that tense in its lesson.',
    attenzione: 'Some passive forms are rare: the note under the examples says which form is normally used instead.'
  },

  sync: {
    titolo: 'Sync with Dropbox',
    breve: 'Keeps your answers, marks and sections read the same on all your devices, through a file in your Dropbox.',
    serve: 'To start on the phone and go on with the tablet without exporting and importing copies.',
    come: 'Tap Connect on each device and allow the app on the Dropbox page. After that it syncs by itself: when the app opens, a few seconds after a change, and when the network is back. For every sentence the most recent answer stays.',
    opzioni: 'The two arrows at the top show the state: a tick when everything is synced, a ring when changes are waiting, a dash when you are offline, an exclamation mark when something is wrong. Tap them to sync at once. Sync now: does the same. Disconnect: this device stops syncing; the answers stay here and in the file.',
    attenzione: 'The app sees only its own folder in your Dropbox. Theme and other preferences stay on each device. After an import with Replace, the answers that are on Dropbox come back at the next sync. "Not set up yet" means that this copy of the app has no Dropbox key.'
  },

  // ----- voci comuni a tutte le app: da tenere, adattando le parole -----
  tema: {
    titolo: 'Theme',
    breve: 'Light or dark colours. Automatic follows the choice of your phone or computer.',
    opzioni: 'Automatic: changes by itself when the device goes from light to dark, even while the app is open. Light and Dark: always the same.',
    attenzione: 'The choice is valid on this device only.'
  },
  avvio: {
    titolo: 'Opening screen',
    breve: 'The screen with the logo and the name that appears when you open the app. Keep it short, make it stay until you enter, or turn it off.',
    opzioni: 'Timed: it stays for about 1,6 seconds and a tap skips it. On tap: it stays until you tap anywhere, or press Enter, Space or Esc. Off: the app opens directly.',
    come: 'It appears once per session: it does not come back when you reload the page.',
    attenzione: 'If the device is set to "reduce motion", the timed screen does not appear and the other one has no animation.'
  },
  aiuti: {
    titolo: 'Help icons',
    breve: 'The small "i" next to a label opens a short explanation. You can hide the icons when you no longer need them.',
    come: 'Each "i" opens a box with one or two sentences and the link Read more, which goes to the right place in the Guide. Close the box by tapping outside, with Esc, or by tapping the "i" again.',
    attenzione: 'With the icons hidden, the Guide stays here in the Settings.'
  },
  copia: {
    titolo: 'Backup copy',
    breve: 'Export downloads all your answers in a file. Import brings them back, merging them with the ones here or replacing them.',
    serve: 'To keep your data safe and to move it from the phone to the tablet and back. Without sync the data is only here: without a copy, it is lost if you clear the browser data.',
    come: 'Export makes a .json text file and confirms it. Import first shows what would change, then asks you to choose.',
    opzioni: 'Merge: for every sentence and section it keeps the most recent answer; your preferences stay. Replace: only the content of the file stays, preferences included.',
    attenzione: 'Before importing, the app exports a copy of the present data by itself. The message at the bottom offers Undo for 6 seconds, and only until you change something else: after that, import that copy to go back.'
  },
  protezione: {
    titolo: 'Protected storage',
    breve: 'The app asks the browser not to delete the data when space is low. The browser decides.',
    come: 'Browsers usually agree for apps that are installed or used often. The app asks each time it opens and does not show the answer.',
    attenzione: 'Even with protected storage, export a copy from time to time.'
  },
  salvataggio: {
    titolo: 'Saving',
    breve: 'Every change is saved at once on this device. If saving fails, the last changes stay only while the app is open: export a copy so that you do not lose them.',
    come: 'When saving fails a strip appears under the top bar and stays until the problem is solved: Export downloads a copy with all the changes, Retry saves once more. The time of the last save is in the Settings, under Data.',
    esempio: 'It happens when the device has no space left. Some private windows do not allow storage at all: the strip says so when the app opens, and nothing is saved.',
    attenzione: 'If the saved data cannot be read, the app does not delete it: it sets it aside, if there is space, and asks if you want to download it or start again. With two tabs open, the last save counts.'
  },
  aggiornamento: {
    titolo: 'Version and updates',
    breve: 'The version number is at the bottom of the Settings. When a new version is out, a message appears with the button Update.',
    come: 'The app checks when it opens and each time it comes back to the front. The message stays for 10 seconds; after that, the button is at the bottom of the Settings. Update saves the data, reloads and confirms the version; if you ignore it, the new version comes in the next time you open the app.',
    attenzione: 'After the first time, the app also works offline.'
  }
};
