import { z } from 'zod';
import { Board } from './board-schema';

// Stable ids: never renamed once live. Progress, audio and saved words depend on them.
const Id = z.string().regex(/^[a-z0-9][a-z0-9.-]*$/);
export const CharId = z.enum(['maya', 'jonas', 'schulz', 'ozturk', 'lena', 'sophie', 'priya', 'brandt', 'carlos', 'aylin', 'amma', 'stefan', 'ute', 'kowalski', 'extra', 'narrator']);
export const Mood = z.enum(['neutral', 'happy', 'confused', 'surprised']);
export const Scene = z.enum(['kitchen', 'stairwell', 'spaeti', 'office', 'street', 'ubahn', 'bakery', 'cafe', 'waiting-room', 'park', 'gasthaus', 'flea-market', 'bedroom', 'supermarket', 'department-store', 'taxi', 'pharmacy', 'gym', 'post-office', 'station', 'classroom', 'living-room', 'christmas-market', 'hairdresser', 'amt', 'seaside', 'hospital']);
export const TimeOfDay = z.enum(['morning', 'day', 'evening', 'night']);

export const Line = z.object({
  id: Id,
  who: CharId,
  mood: Mood.default('neutral'),
  de: z.string().min(1),
  en: z.string().min(1),
  stage: z.string().optional(),            // "(holds up a plastic bag)"
  mistake: z.boolean().optional(),         // a deliberate slip by the learner: shown, but never voiced, played or offered for Say it
  voice: z.string().optional(),            // one-off override, e.g. de-CH for "Grüezi mitenand!"
  name: z.string().optional(),             // walk-ons (who: "extra") are named per line: "Seller", "Herr Becker"
  look: z.number().int().min(0).max(3).optional(), // which of the 4 generic avatars a walk-on uses; a recurring one keeps its number
});

// Writing shown as itself, never as speech bubbles: an email, a letter, a note, a printed card, a form, a display or a phone chat.
// Each German part has its own id, so it can be glossed and voiced; `who` is the writer, whose voice reads it.
const WrittenPart = z.object({ id: Id, de: z.string().min(1), en: z.string().optional() });
const LetterParts = {
  who: CharId.default('narrator'),
  greeting: WrittenPart,
  body: z.array(WrittenPart).min(1),
  closing: WrittenPart,
  signature: z.string().min(1),
};
const NoteParts = {
  who: CharId.default('narrator'),
  heading: z.string().optional(),
  headingEn: z.string().optional(),
  greeting: WrittenPart.optional(),
  body: z.array(WrittenPart).min(1),
  closing: WrittenPart.optional(),
  signature: z.string().optional(),
};
export const Written = z.discriminatedUnion('format', [
  z.object({ format: z.literal('email'), ...LetterParts, from: z.string().min(1), to: z.string().min(1), subject: z.string().min(1), subjectEn: z.string().optional() }),
  z.object({ format: z.literal('letter'), ...LetterParts, place: z.string().optional(), date: z.string().optional() }),
  z.object({ format: z.literal('note'), ...NoteParts }),            // a Zettel, a notice on the door, the Hausordnung
  z.object({ format: z.literal('card'), ...NoteParts, heading: z.string().min(1) }), // a printed card, such as the post office's
  z.object({ format: z.literal('form'), who: CharId.default('narrator'), heading: z.string().min(1), headingEn: z.string().optional(),
             issuer: z.string().optional(),                           // who the form is from: "Fitnessstudio Prenzlauer Berg"
             fields: z.array(z.object({ id: Id, label: z.string().min(1), value: z.string().min(1), en: z.string().optional() })).min(1),
             choices: z.array(z.object({ id: Id, label: z.string().min(1), en: z.string().optional(), options: z.array(z.string().min(1)).min(2), chosen: z.number().int().min(0) })).default([]),
             place: z.string().optional(), date: z.string().optional(), signature: z.string().optional() }),
  z.object({ format: z.literal('screen'), heading: z.string().optional(), lines: z.array(WrittenPart).min(1) }), // a ticket display, a departure board
  z.object({ format: z.literal('chat'), messages: z.array(Line.extend({ time: z.string().optional() })).min(1) }), // text messages on a phone
]);

export const Word = z.object({
  id: Id,                                  // "w.guten-morgen", shared across lessons
  de: z.string(),
  en: z.string(),
  pos: z.enum(['noun', 'verb', 'adj', 'adv', 'phrase', 'number', 'other']),
  article: z.enum(['der', 'die', 'das']).optional(),
  plural: z.string().optional(),
  thirdPerson: z.string().optional(),      // er/sie/es form: "fährt"
}).refine((w) => w.pos !== 'noun' || !!w.article, { message: 'Every noun needs der, die or das' });

// The longer teaching after an answer. `explain` says why the answer is right and what to remember; `whyNot` has one line per option
// (same order as `options`, empty for the right one) saying why that option is wrong, shown when the learner picks it.
const Detail = { explain: z.string().optional(), whyNot: z.array(z.string()).optional() };
// English for words the learner has not met yet, shown under the question.
const Gloss = { gloss: z.string().min(1).optional() };

export const Question = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('choice'), id: Id, q: z.string(), ...Gloss, options: z.array(z.string()).min(2).max(4),
             answer: z.number().int().min(0), why: z.string(), ...Detail }),
  // Listen and choose: the learner hears `audio` (the text stays hidden until they answer, or they can ask to see it) and picks
  // what they heard, in German (`optionsAre: 'de'`) or as the English meaning (`'en'`). Scored like a choice question. `hint` is for a learner who cannot play audio: it must never be the German text itself (the options often contain it), so it is the English meaning and a test checks it. Without a hint the text can be shown instead.
  z.object({ kind: z.literal('listen'), id: Id, q: z.string(), ...Gloss, audio: z.object({ text: z.string().min(1), who: CharId.default('narrator') }),
             optionsAre: z.enum(['de', 'en']).default('de'), options: z.array(z.string()).min(2).max(4),
             hint: z.string().min(1).optional(), answer: z.number().int().min(0), why: z.string(), ...Detail }),
  z.object({ kind: z.literal('order'), id: Id, q: z.string(), ...Gloss, tokens: z.array(z.string()).min(2),
             answer: z.array(z.number().int()), why: z.string(), explain: z.string().optional() }),          // "Deutsch / lerne / ich"
  z.object({ kind: z.literal('typed'), id: Id, q: z.string(), ...Gloss, accept: z.array(z.string()).min(1), why: z.string(), explain: z.string().optional() }),
]);

// Explore: "items" is the generic tap-to-reveal; the rest are special widgets in a small registry.
export const ExploreBody = z.discriminatedUnion('widget', [
  z.object({ widget: z.literal('items'), items: z.array(z.object({ id: Id, label: z.string(), de: z.string(),
             detail: z.string(), who: CharId.optional(), line: Line.optional(),
             listen: z.boolean().optional() })) }),   // listen: show a Listen button for `de` when the item is open
  z.object({ widget: z.literal('table'), columns: z.array(z.string()), rows: z.array(z.array(z.string())),
             deColumns: z.array(z.number().int()).default([0]) }),
  z.object({ widget: z.literal('timeSlider'), from: z.number(), to: z.number(),
             bands: z.array(z.object({ until: z.number(), de: z.string(), when: z.string(), note: z.string() })),
             who: CharId.optional(), presets: z.array(z.object({ hour: z.number(), label: z.string() })).optional() }),
  z.object({ widget: z.literal('map'), pins: z.array(z.object({ id: Id, label: z.string(), places: z.string(),
             hello: z.string(), detail: z.string(), x: z.number(), y: z.number(), line: Line.optional() })) }),
]);

// "Think it through": one sentence built a move at a time. In a 'step' move the learner reads a question, its answer and why;
// in a 'try' move they pick the answer first. `build` is the German so far, with the part this move added in **bold**.
const WalkMove = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('step'), id: Id, ask: z.string(), answer: z.string(), why: z.string().optional(), build: z.string().optional() }),
  z.object({ kind: z.literal('try'), id: Id, prompt: z.string(), options: z.array(z.string()).min(2).max(3), answer: z.number().int().min(0),
             explain: z.string(), whyNot: z.array(z.string()).optional(), build: z.string().optional() }),
]);

// ---- A2 skills steps ----
// Exercise questions (Hören and Lesen, exam style). They are saved and checked on the server like quiz questions, but never
// count towards the lesson score. `trueFalse` is a German statement marked richtig or falsch; `choice` is a/b/c.
export const ExerciseQuestion = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('trueFalse'), id: Id, statement: z.string().min(1), answer: z.boolean(), why: z.string(), explain: z.string().optional() }),
  z.object({ kind: z.literal('choice'), id: Id, q: z.string().min(1), options: z.array(z.string()).min(2).max(4),
             answer: z.number().int().min(0), why: z.string(), ...Detail }),
]);

// What the learner listens to or reads. `listen` is a transcript voiced line by line (hidden until the questions are answered,
// or on request); `read` is a German text shaped like the real thing; `sign` is a real photo of a sign or notice, with its text
// written out for anyone who cannot read the photo.
export const ExerciseSource = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('listen'), place: z.string().optional(), lines: z.array(Line).min(1) }),
  z.object({ kind: z.literal('read'), format: z.enum(['email', 'letter', 'ad', 'notice', 'chat', 'article', 'text']),
             heading: z.string().optional(), from: z.string().optional(), to: z.string().optional(), subject: z.string().optional(),
             text: z.string().min(1) }),
  z.object({ kind: z.literal('sign'), picture: Id, text: z.string().min(1) }),
  z.object({ kind: z.literal('written'), written: Written }), // an email, letter, note or form in its real shape
]);

// A tappable spot on a photo, placed in percent of the photo's width and height so it lines up at any size.
export const Hotspot = z.object({
  id: Id,
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  de: z.string().min(1),                    // the word without its article: "Tafel"
  article: z.enum(['der', 'die', 'das']).optional(),
  en: z.string().min(1),
});

const base = { id: Id, title: z.string() };
export const Step = z.discriminatedUnion('type', [
  z.object({ ...base, type: z.literal('cast') }),
  z.object({ ...base, type: z.literal('dialogue'), caption: z.string().optional(),
             moments: z.array(z.object({ id: Id, scene: Scene, time: TimeOfDay, place: z.string(),
                                         lines: z.array(Line).default([]), written: Written.optional(), // a moment has lines, a written text, or both
                                         writtenFirst: z.boolean().default(false), // the written text comes before the lines (a display, then talk)
                                         collects: z.array(z.string()).default([]) })).min(1) }),
  z.object({ ...base, type: z.literal('explore'), intro: z.string().optional(), body: ExploreBody,
             fact: z.string().optional() }),
  z.object({ ...base, type: z.literal('flipCards'), prompt: z.string(),
             cards: z.array(z.object({ id: Id, de: z.string(), back: z.string(), wordId: Id.optional() })) }),
  z.object({ ...base, type: z.literal('mistakes'),
             items: z.array(z.object({ id: Id, when: z.string(), setup: z.string(), said: Line, reply: Line, fix: z.string() })) }),
  z.object({ ...base, type: z.literal('fact'), text: z.string() }),
  z.object({ ...base, type: z.literal('walkthrough'), goal: z.string(), moves: z.array(WalkMove).min(5).max(12), board: Board.optional(),
             finish: z.object({ de: z.string(), who: CharId.default('narrator') }) }),
  z.object({ ...base, type: z.literal('quiz'), questions: z.array(Question).min(4).max(10) }),
  // Grammar practice right after the grammar is taught: the rule in one line, then drills with the quiz's question kinds.
  // Saved and checked like quiz answers, never scored; the learner can retry the ones they missed.
  z.object({ ...base, type: z.literal('practice'), rule: z.string().min(1), questions: z.array(Question).min(4).max(12) }),
  // Hören or Lesen, exam style: a source and 1 to 8 questions on one screen, so the text stays in view while answering.
  z.object({ ...base, type: z.literal('exercise'), skill: z.enum(['hoeren', 'lesen']), part: z.string().optional(), intro: z.string().optional(),
             source: ExerciseSource, questions: z.array(ExerciseQuestion).min(1).max(8) }),
  // Schreiben, Sprechen or Bild beschreiben: the task, its points and useful words, an optional photo with hotspots, and a model
  // answer revealed on request. Self-checked: what the learner writes stays in the browser and is never scored or saved.
  z.object({ ...base, type: z.literal('yourTurn'), skill: z.enum(['schreiben', 'sprechen', 'bild']), part: z.string().optional(),
             task: z.string().min(1), points: z.array(z.string()).default([]), words: z.array(z.string()).default([]),
             picture: z.object({ id: Id, spots: z.array(Hotspot).min(1).max(9) }).optional(),
             wordTarget: z.object({ min: z.number().int().min(1), max: z.number().int().min(1) }).optional(),
             model: z.object({ who: CharId.default('narrator'), lines: z.array(z.object({ de: z.string().min(1), en: z.string().optional() })).default([]),
                              written: Written.optional() }), // a model email or letter is shown as one; otherwise sentence by sentence
             tip: z.string().optional() }),
]);

export const Lesson = z.object({
  $schema: z.string().optional(),
  id: Id,                                  // "a1-01", "a1-e1"
  number: z.string(),                      // "1", "E1": matches the playlist
  module: Id,                              // "a1-m1"
  title: z.string(),
  goal: z.string(),
  minutes: z.number().int().min(5).max(30),         // A2 lessons train all five skills, so up to 30
  videoUrl: z.string().url().optional(),
  dependsOn: z.array(Id).default([]),
  story: z.object({ previously: z.string().optional(), teaser: z.string().optional() }),
  words: z.array(Word),
  steps: z.array(Step).min(3),
  scoreBands: z.array(z.object({ min: z.number().int(), text: z.string(), revisit: Id.optional() })).min(1),
  task: z.object({ text: z.string(), checklist: z.array(z.string()).min(1) }),   // shown on the Done screen
});

export type Lesson = z.infer<typeof Lesson>;
export type Step = z.infer<typeof Step>;
export type Line = z.infer<typeof Line>;
export type ExerciseQuestion = z.infer<typeof ExerciseQuestion>;
export type ExerciseSource = z.infer<typeof ExerciseSource>;
export type Hotspot = z.infer<typeof Hotspot>;
export type Written = z.infer<typeof Written>;
