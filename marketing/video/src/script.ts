// Every word, timing and scene order in the film lives here, so copy can change without touching animation code.
// Durations are in frames at 30 fps. Transitions overlap neighbouring scenes, so the film is
// sum(durations) - (scenes - 1) * TRANSITION frames long.

export const FPS = 30;
export const TRANSITION = 15;
export const URL = "langbuddy.app";

export const scenes = {
  hook: {
    duration: 95,
    german: { de: "Ich gebe dem Mann das Buch.", en: "I give the man the book." },
    captions: ["Moving to Germany?", "Your class went too fast."],
  },
  meet: {
    duration: 110,
    title: "Meet your German buddy.",
    sub: "Story lessons, an AI tutor, a dictionary and your own notes.",
    // The cast (content/a1/cast.json).
    cast: [
      { who: "maya" as const, name: "Maya" },
      { who: "jonas" as const, name: "Jonas" },
      { who: "schulz" as const, name: "Frau Schulz" },
      { who: "ozturk" as const, name: "Herr Öztürk" },
      { who: "lena" as const, name: "Lena" },
      { who: "sophie" as const, name: "Sophie" },
    ],
  },
  lessons: {
    duration: 165,
    // The real scene step of the first lesson (content/a1/lessons/a1-00.json, "Maya's first coach", moment 2).
    title: "Maya's first coach",
    goal: "Say any German word out loud with confidence, using a few sound rules that almost never break.",
    tabs: ["Kitchen", "Kitchen"],
    place: "Kitchen · 20:30",
    lines: [
      { who: "maya" as const, name: "Maya", mood: "confused" as const, de: "Ich spreche so schlecht!", en: "I speak so badly!" },
      { who: "jonas" as const, name: "Jonas", mood: "surprised" as const, de: "Nein! Du sprichst gut. Wirklich!", en: "No! You speak well. Really!" },
      { who: "maya" as const, name: "Maya", mood: "neutral" as const, de: "Wirklich?", en: "Really?" },
      { who: "jonas" as const, name: "Jonas", mood: "happy" as const, de: "Ja. Und Fehler sind okay. Alle machen Fehler.", en: "Yes. And mistakes are okay. Everyone makes mistakes." },
    ],
    captions: ["Short story lessons.", "A cast you get to know."],
  },
  ask: {
    duration: 140,
    question: "Ich gebe dem Mann das Buch. Why dem?",
    reply: [
      { bold: "dem Mann", rest: " is dative: the person who gets something." },
      { bold: "das Buch", rest: " is accusative: the thing you give." },
    ],
    word: { article: "das" as const, de: "Buch", plural: "die Bücher", en: "book", label: "noun · neuter" },
    saved: "Saved to your Collection",
    captions: ["Ask the tutor why.", "Tap a word. It's saved."],
  },
  dictionary: {
    duration: 165,
    search: "sprechen",
    entry: {
      label: "verb · irregular",
      lemma: "sprechen",
      english: "to speak",
      sense: { meaning: "to speak", german: "Ich spreche ein bisschen Deutsch.", focus: "spreche", english: "I speak a little German." },
      forms: [
        { label: "Present", value: "spricht" },
        { label: "Simple past", value: "sprach" },
        { label: "Perfect", value: "hat gesprochen" },
        { label: "Imperative", value: "sprich" },
      ],
    },
    // "See full conjugation" opens the chat with this message (lib/words/conjugation-link.ts).
    message: 'Show me the full conjugation of "sprechen".',
    table: [
      ["ich", "spreche"],
      ["du", "sprichst"],
      ["er/sie/es", "spricht"],
      ["wir", "sprechen"],
      ["ihr", "sprecht"],
      ["sie/Sie", "sprechen"],
    ],
    tip: "The vowel changes for du and er/sie/es: e becomes i.",
    captions: ["Look up any word.", "One tap: every form."],
  },
  notes: {
    duration: 130,
    // Curated titles are real notes (content/notes); the personal one is the tutor reply saved in the Ask scene.
    personal: { title: "Why dem Mann? The dative", preview: "dem Mann is dative: the person who gets something. das Buch is accusative: the thing you give.", topic: "Cases", date: "Sat, 31-10-2026" },
    curated: [
      { title: "The accusative: the direct object", preview: "The accusative marks the thing the verb acts on. Only masculine changes: der → den, ein → einen, kein → keinen.", topic: "Cases", date: "Mon, 05-10-2026" },
      { title: "der, die, das: the three genders", preview: "Every noun is masculine (der), feminine (die) or neuter (das), and the plural is always die.", topic: "Articles", date: "Mon, 05-10-2026" },
      { title: "Word order: the verb comes second", preview: "In a German statement the verb is always the second idea. Whatever starts the sentence, the verb comes next: Heute gehe ich ins Kino.", topic: "Word order", date: "Mon, 05-10-2026" },
    ],
    // The first rows of the real accusative note's table.
    dialogTable: [
      ["", "Nominative (the doer)", "Accusative (the object)"],
      ["masculine", "der / ein / kein Kaffee", "den / einen / keinen Kaffee"],
      ["feminine", "die / eine / keine Brezel", "die / eine / keine Brezel"],
    ],
    captions: ["Grammar notes, curated and your own.", "Every note can quiz you."],
  },
  weak: {
    duration: 185,
    sources: ["Lessons", "Quizzes", "Ask", "Words", "Notes"],
    signals: [
      { text: "Falsch · dem Mann", kind: "wrong" as const },
      { text: "die Zeitung", kind: "article" as const },
      { text: "Asked about cases · 3 days", kind: "chat" as const },
    ],
    centre: "Your weak spots",
    ranking: ["Cases", "Articles", "Word order"],
    outputs: ["Practice", "Ask", "Progress"],
    captions: ["Every answer teaches it.", "It finds your weak spots."],
  },
  practice: {
    duration: 140,
    focusTopic: "Cases",
    focusInsight: "You missed 3 of 5 recent answers on cases. A short round could help.",
    question: { prompt: "Ich helfe ___ Frau.", en: "I'm helping the woman.", options: ["die", "der", "den"], picked: "die", right: "der", why: "helfen takes the dative: die Frau becomes der Frau." },
    comeBack: "Missed words come back sooner.",
    caption: "Quizzes made from your own mistakes.",
  },
  end: {
    duration: 130,
    pitch: "A German tutor that learns where you struggle.",
    sub: "Built for people moving to Germany. Free A1 course.",
    cta: "Try Lang Buddy",
  },
} as const;

export const order = ["hook", "meet", "lessons", "ask", "dictionary", "notes", "weak", "practice", "end"] as const;

export const totalFrames = order.reduce((n, k) => n + scenes[k].duration, 0) - (order.length - 1) * TRANSITION;
