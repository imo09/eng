// TEMPI VERBALI - la vista "Tenses": i dodici tempi (tre tempi per quattro aspetti), ognuno con forma, usi, linea del tempo, esempi, parole segnale e il suo passivo.
// Scritto una volta partendo dalla scheda "All Tenses Timeline" della cartella ENG su Drive (in fonti/tempi/tenses-timeline.html): i testi sono i suoi, parola per parola.
// Si aggiorna a mano, qui: negli esempi a = ausiliare, v = verbo, s = parola segnale (gli stessi segni delle lezioni).
// disegno: la linea del tempo di un uso, in unità di un disegno largo 240 con "now" a 120. x = azioni finite (small: piccole), wave = azione in corso, waves = due azioni insieme,
//   bar = stato o durata, arrow = da un'azione al punto di riferimento, ref = punto di riferimento, brace = durata con la sua scritta, dotted = piano da adesso, tag = scritta sopra un punto.
// regola: lezione e sezione che spiegano quel tempo (si mostra il rimando solo se la sezione esiste). La disegna src/62-tempi.js.
const TEMPI = {
  guida: "Twelve tenses: time across (past, present, future), aspect down (simple, continuous, perfect, perfect continuous). Each tense shows its form, its uses with a timeline and examples for each, and the signal words that point to it.",
  passivo: "Passive voice: object + be (in the tense of the active verb) + V3. Same uses as the active, in the same order.",
  tempi: [["past", "Past"], ["present", "Present"], ["future", "Future"]],
  aspetti: [
    { id: "simple", nome: "Simple", nota: "a fact, a finished action" },
    { id: "cont", nome: "Continuous", nota: "be + -ing: in progress" },
    { id: "perf", nome: "Perfect", nota: "have / had + V3: done before a point" },
    { id: "perfcont", nome: "Perfect Continuous", nota: "have / had been + -ing: how long, up to a point" }
  ],
  segni: [["x", "single finished action"], ["onda", "action in progress"], ["riferimento", "reference point"], ["barra", "state or duration"], ["durata", "length of time (for / since)"], ["piano", "plan from now"], ["adesso", "now"]],
  forme: {
    "past-simple": { nome: "Past simple", forma: "I <span class=\"v\">ate</span>", segnali: "yesterday, ago, last week, in 2005, when", regola: "A01/A01-past-simple",
      usi: [
        { titolo: "Past action", disegno: {x: [62]}, esempi: ["I <span class=\"v\">ate</span> <span class=\"s\">at lunchtime</span>."] },
        { titolo: "Past habit / repeated action", disegno: {x: [30, 52, 74, 96], small: true}, esempi: ["I <span class=\"v\">played</span> the violin <span class=\"s\">when</span> I <span class=\"v\">was</span> young."] }
      ],
      passivo: { formula: "was / were + V3", forma: "The cake <span class=\"a\">was</span> <span class=\"v\">eaten</span>", regola: "A05/A05-past-simple-passive",
        usi: [
          { titolo: "Past action", esempi: ["The sandwiches <span class=\"a\">were</span> <span class=\"v\">eaten</span> <span class=\"s\">at lunchtime</span>."] },
          { titolo: "Past habit / repeated action", esempi: ["The violin <span class=\"a\">was</span> <span class=\"v\">played</span> every evening <span class=\"s\">when</span> I <span class=\"v\">was</span> young."] }
        ] } },
    "past-cont": { nome: "Past continuous", forma: "I <span class=\"a\">was</span> <span class=\"v\">eating</span>", segnali: "when, while, at 8 pm, at this time yesterday", regola: "A01/A01-past-continuous",
      usi: [
        { titolo: "Ongoing past action (if interrupted, the past simple follows)", disegno: {wave: [28, 96], x: [76]}, esempi: ["I <span class=\"a\">was</span> <span class=\"v\">eating</span> <span class=\"s\">when</span> she <span class=\"v\">arrived</span>."] },
        { titolo: "Parallel actions", disegno: {waves: [[28, 100, -7], [28, 100, 7]]}, esempi: ["I <span class=\"a\">was</span> <span class=\"v\">writing</span> <span class=\"s\">while</span> she <span class=\"a\">was</span> <span class=\"v\">dictating</span>."] }
      ],
      passivo: { formula: "was / were being + V3", forma: "The cake <span class=\"a\">was being</span> <span class=\"v\">eaten</span>", regola: "A05/A05-past-continuous-passive",
        usi: [
          { titolo: "Ongoing past action", esempi: ["Lunch <span class=\"a\">was being</span> <span class=\"v\">served</span> <span class=\"s\">when</span> she <span class=\"v\">arrived</span>."] },
          { titolo: "Parallel actions", esempi: ["The letter <span class=\"a\">was being</span> <span class=\"v\">written</span> <span class=\"s\">while</span> it <span class=\"a\">was being</span> <span class=\"v\">dictated</span>."] }
        ] } },
    "past-perf": { nome: "Past perfect", forma: "I <span class=\"a\">had</span> <span class=\"v\">eaten</span>", segnali: "by, by the time, already, never ... before, because", regola: "A01/A01-past-perfect",
      usi: [
        { titolo: "Completed past action before a 2nd past action (in the past simple)", disegno: {x: [38], arrow: [38, 88], ref: 88}, esempi: ["I <span class=\"a\">had</span> <span class=\"v\">eaten</span> <span class=\"s\">before</span> she <span class=\"v\">arrived</span>."] },
        { titolo: "Duration of a completed action", disegno: {bar: [18, 58], arrow: [58, 92], ref: 92}, esempi: ["I <span class=\"a\">had</span> <span class=\"v\">finished</span> my dinner <span class=\"s\">before</span> I <span class=\"v\">met</span> my friends.", "The room <span class=\"v\">looked</span> dirty <span class=\"s\">because</span> nobody <span class=\"a\">had</span> <span class=\"v\">cleaned</span> it <span class=\"s\">for</span> weeks."] },
        { titolo: "Experience up to a past moment", disegno: {x: [30, 56], small: true, ref: 92}, esempi: ["We <span class=\"a\">had</span> <span class=\"s\">never</span> <span class=\"v\">been</span> to France <span class=\"s\">before</span> 2005."] }
      ],
      passivo: { formula: "had been + V3", forma: "The cake <span class=\"a\">had been</span> <span class=\"v\">eaten</span>", regola: "A05/A05-past-perfect-passive",
        usi: [
          { titolo: "Completed past action before a 2nd past action", esempi: ["The cake <span class=\"a\">had been</span> <span class=\"v\">eaten</span> <span class=\"s\">before</span> she <span class=\"v\">arrived</span>."] },
          { titolo: "Duration of a completed action", esempi: ["Dinner <span class=\"a\">had been</span> <span class=\"v\">finished</span> <span class=\"s\">before</span> I <span class=\"v\">met</span> my friends.", "The room <span class=\"v\">looked</span> dirty <span class=\"s\">because</span> it <span class=\"a\">hadn't been</span> <span class=\"v\">cleaned</span> <span class=\"s\">for</span> weeks."] },
          { titolo: "Experience up to a past moment", esempi: ["The castle <span class=\"a\">had</span> <span class=\"s\">never</span> <span class=\"a\">been</span> <span class=\"v\">opened</span> to the public <span class=\"s\">before</span> 2005."] }
        ],
        nota: "be has no object, so We had never been to France has no passive: a new example is given." } },
    "past-perfcont": { nome: "Past perfect continuous", forma: "I <span class=\"a\">had been</span> <span class=\"v\">eating</span>", segnali: "for + duration, all day, all evening, before", regola: "A01/A01-past-perfect-continuous",
      usi: [
        { titolo: "Interrupted ongoing past action (the past simple follows)", disegno: {wave: [24, 90], ref: 90, brace: [24, 90, "for 20 min"]}, esempi: ["I <span class=\"a\">had been</span> <span class=\"v\">waiting</span> <span class=\"s\">for</span> 20 minutes <span class=\"s\">before</span> she <span class=\"v\">arrived</span>."] }
      ],
      passivo: { formula: "had been being + V3 (rare)", forma: "The cake <span class=\"a\">had been being</span> <span class=\"v\">eaten</span>",
        usi: [
          { titolo: "Interrupted ongoing past action", esempi: ["The road <span class=\"a\">had been being</span> <span class=\"v\">repaired</span> <span class=\"s\">for</span> 20 minutes <span class=\"s\">before</span> she <span class=\"v\">arrived</span>."] }
        ],
        nota: "wait has no object, so a new example is given. This form is rare: the active (They had been repairing the road ...) is normally used." } },
    "present-simple": { nome: "Present simple", forma: "I <span class=\"v\">eat</span>", segnali: "every day, usually, always, never", regola: "A02/A02-present-simple",
      usi: [
        { titolo: "Habit / repeated action", disegno: {x: [34, 77, 120, 163, 206], small: true}, esempi: ["I <span class=\"v\">eat</span> salad <span class=\"s\">every day</span>."] },
        { titolo: "Facts", disegno: {bar: [12, 224]}, esempi: ["The sun <span class=\"v\">rises</span>."] }
      ],
      passivo: { formula: "am / is / are + V3", forma: "The cake <span class=\"a\">is</span> <span class=\"v\">eaten</span>", regola: "A05/A05-present-simple-passive",
        usi: [
          { titolo: "Habit / repeated action", esempi: ["Salad <span class=\"a\">is</span> <span class=\"v\">eaten</span> <span class=\"s\">every day</span>."] },
          { titolo: "Facts", esempi: ["English <span class=\"a\">is</span> <span class=\"v\">spoken</span> all over the world."] }
        ],
        nota: "rise has no object, so The sun rises has no passive: a new example is given." } },
    "present-cont": { nome: "Present continuous", forma: "I <span class=\"a\">am</span> <span class=\"v\">eating</span>", segnali: "now, at the moment, tonight", regola: "A02/A02-present-continuous",
      usi: [
        { titolo: "Action happening right now", disegno: {wave: [98, 142]}, esempi: ["I <span class=\"a\">am</span> <span class=\"v\">eating</span> my lunch."] },
        { titolo: "Planned future action", disegno: {dotted: [120, 182], x: [182]}, esempi: ["I <span class=\"a\">am</span> <span class=\"v\">going</span> out <span class=\"s\">tonight</span>."] }
      ],
      passivo: { formula: "am / is / are being + V3", forma: "The cake <span class=\"a\">is being</span> <span class=\"v\">eaten</span>", regola: "A05/A05-present-continuous-passive",
        usi: [
          { titolo: "Action happening right now", esempi: ["My lunch <span class=\"a\">is being</span> <span class=\"v\">cooked</span> <span class=\"s\">now</span>."] },
          { titolo: "Planned future action", esempi: ["A party <span class=\"a\">is being</span> <span class=\"v\">held</span> <span class=\"s\">tonight</span>."] }
        ],
        nota: "go has no object, so I am going out has no passive: a new example is given." } },
    "present-perf": { nome: "Present perfect", forma: "I <span class=\"a\">have</span> <span class=\"v\">eaten</span>", segnali: "ever, never, already, yet, twice, since, for", regola: "A02/A02-present-perfect",
      usi: [
        { titolo: "Past action, time not stated", disegno: {x: [46, 80], arrow: [80, 120]}, esempi: ["I <span class=\"a\">have</span> <span class=\"v\">eaten</span> squid <span class=\"s\">twice</span>."] },
        { titolo: "Duration from the past to now", disegno: {bar: [44, 120], brace: [44, 120, "since 2010"]}, esempi: ["I <span class=\"a\">have</span> <span class=\"v\">lived</span> here <span class=\"s\">since</span> 2010."] }
      ],
      passivo: { formula: "have / has been + V3", forma: "The cake <span class=\"a\">has been</span> <span class=\"v\">eaten</span>", regola: "A05/A05-present-perfect-passive",
        usi: [
          { titolo: "Past action, time not stated", esempi: ["This film <span class=\"a\">has been</span> <span class=\"v\">shown</span> on TV <span class=\"s\">twice</span>."] },
          { titolo: "Duration from the past to now", esempi: ["This house <span class=\"a\">has been</span> <span class=\"v\">owned</span> by my family <span class=\"s\">since</span> 2010."] }
        ],
        nota: "live has no object, so I have lived here has no passive: a new example is given." } },
    "present-perfcont": { nome: "Present perfect continuous", forma: "I <span class=\"a\">have been</span> <span class=\"v\">eating</span>", segnali: "for, since, all day, how long", regola: "A02/A02-present-perfect-continuous",
      usi: [
        { titolo: "Action started in the past, continuing to now", disegno: {wave: [46, 120]}, esempi: ["I <span class=\"a\">have been</span> <span class=\"v\">eating</span> cake <span class=\"s\">all day</span>."] },
        { titolo: "Duration from the past to now", disegno: {wave: [46, 120], brace: [46, 120, "for 3 years"]}, esempi: ["I <span class=\"a\">have been</span> <span class=\"v\">working</span> here <span class=\"s\">for</span> 3 years."] }
      ],
      passivo: { formula: "have / has been being + V3 (rare)", forma: "The cake <span class=\"a\">has been being</span> <span class=\"v\">eaten</span>",
        usi: [
          { titolo: "Action started in the past, continuing to now", esempi: ["The road <span class=\"a\">has been being</span> <span class=\"v\">repaired</span> <span class=\"s\">all day</span>."] },
          { titolo: "Duration from the past to now", esempi: ["The bridge <span class=\"a\">has been being</span> <span class=\"v\">built</span> <span class=\"s\">for</span> 3 years."] }
        ],
        nota: "This form is rare: the active (They have been building the bridge for 3 years) or has been under construction is normally used." } },
    "future-simple": { nome: "Future simple", forma: "I <span class=\"a\">will</span> <span class=\"v\">eat</span>", segnali: "tomorrow, next week, soon, at + time", regola: "A03/A03-future-simple",
      usi: [
        { titolo: "Future action", disegno: {x: [182]}, esempi: ["I <span class=\"a\">will</span> <span class=\"v\">eat</span> <span class=\"s\">at lunchtime</span>."] },
        { titolo: "Scheduled future event (present simple form)", disegno: {x: [182], tag: [182, "11:20"]}, esempi: ["My plane <span class=\"v\">lands</span> <span class=\"s\">at 11:20</span>."] }
      ],
      passivo: { formula: "will be + V3", forma: "The cake <span class=\"a\">will be</span> <span class=\"v\">eaten</span>", regola: "A05/A05-future-simple-passive",
        usi: [
          { titolo: "Future action", esempi: ["Lunch <span class=\"a\">will be</span> <span class=\"v\">served</span> <span class=\"s\">at 1 pm</span>."] },
          { titolo: "Scheduled future event (present simple form)", esempi: ["The meeting <span class=\"a\">is</span> <span class=\"v\">held</span> <span class=\"s\">at 11:20</span>."] }
        ],
        nota: "land has no object, so My plane lands has no passive: a new example is given, with the present simple passive (is + V3)." } },
    "future-cont": { nome: "Future continuous", forma: "I <span class=\"a\">will be</span> <span class=\"v\">eating</span>", segnali: "at this time tomorrow, when", regola: "A03/A03-future-continuous",
      usi: [
        { titolo: "Ongoing future action (if interrupted, the present simple follows)", disegno: {wave: [148, 216], x: [190]}, esempi: ["I <span class=\"a\">will be</span> <span class=\"v\">eating</span> lunch <span class=\"s\">when</span> she <span class=\"v\">arrives</span>."] }
      ],
      passivo: { formula: "will be being + V3 (rare)", forma: "The cake <span class=\"a\">will be being</span> <span class=\"v\">eaten</span>",
        usi: [
          { titolo: "Ongoing future action", esempi: ["Lunch <span class=\"a\">will be being</span> <span class=\"v\">served</span> <span class=\"s\">when</span> she <span class=\"v\">arrives</span>."] }
        ],
        nota: "This form is rare: the active (We will be serving lunch when she arrives) is normally used." } },
    "future-perf": { nome: "Future perfect", forma: "I <span class=\"a\">will have</span> <span class=\"v\">eaten</span>", segnali: "by, by the time, by then", regola: "A03/A03-future-perfect",
      usi: [
        { titolo: "Completed future action before a 2nd action (2nd verb in the present simple)", disegno: {x: [150], arrow: [150, 202], ref: 202}, esempi: ["I <span class=\"a\">will have</span> <span class=\"v\">eaten</span> lunch <span class=\"s\">by the time</span> she <span class=\"v\">arrives</span>.", "<span class=\"s\">By the time</span> she <span class=\"v\">arrives</span>, I <span class=\"a\">will have</span> <span class=\"v\">eaten</span> lunch."] }
      ],
      passivo: { formula: "will have been + V3", forma: "The cake <span class=\"a\">will have been</span> <span class=\"v\">eaten</span>", regola: "A05/A05-future-perfect-passive",
        usi: [
          { titolo: "Completed future action before a 2nd action", esempi: ["Lunch <span class=\"a\">will have been</span> <span class=\"v\">eaten</span> <span class=\"s\">by the time</span> she <span class=\"v\">arrives</span>.", "<span class=\"s\">By the time</span> she <span class=\"v\">arrives</span>, lunch <span class=\"a\">will have been</span> <span class=\"v\">eaten</span>."] }
        ] } },
    "future-perfcont": { nome: "Future perfect continuous", forma: "I <span class=\"a\">will have been</span> <span class=\"v\">eating</span>", segnali: "by + future time ... for + duration", regola: "A03/A03-future-perfect-continuous",
      usi: [
        { titolo: "Duration measured at a time in the future", disegno: {wave: [60, 202], ref: 202, brace: [60, 202, "for 8 years"]}, esempi: ["<span class=\"s\">By next December</span>, I <span class=\"a\">will have been</span> <span class=\"v\">teaching</span> <span class=\"s\">for</span> 8 years."] }
      ],
      passivo: { formula: "will have been being + V3 (very rare)", forma: "The cake <span class=\"a\">will have been being</span> <span class=\"v\">eaten</span>",
        usi: [
          { titolo: "Duration measured at a time in the future", esempi: ["<span class=\"s\">By next December</span>, the course <span class=\"a\">will have been</span> <span class=\"v\">taught</span> <span class=\"s\">for</span> 8 years."] }
        ],
        nota: "This form is almost never used: the future perfect passive (will have been + V3) takes its place, as in the example." } }
  }
};
