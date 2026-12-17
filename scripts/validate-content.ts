/**
 * Validates the Learn course content: parses every JSON file with its zod schema, then checks the
 * rules zod can't express (unique ids, references, answers, speakers, shared word spelling).
 * Prints "file › json.path: message" for each problem and exits 1 if there is any.
 *
 * Run: npm run content:validate
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import type { ZodType } from "zod";
import { Cast, Course } from "../lib/content/course-schema";
import { Pictures } from "../lib/content/picture-schema";
import { DEFAULT_LEVEL, LEVEL_IDS, levelOf, type LevelId } from "../lib/content/levels";
import { Lesson, type Written } from "../lib/content/schema";
import { validateBoard } from "../lib/board/validate";
import { seedNoteSchema } from "../lib/notes/note-schema";
import { checkGap } from "../lib/content/vocabulary-checks";
import { Vocabulary, VocabularyGaps } from "../lib/content/vocabulary-schema";

const root = process.cwd();
const loaderFile = join(root, "lib", "content", "load.ts");

const errors: string[] = [];

function fail(file: string, path: string, message: string) {
  errors.push(`${relative(root, file).replaceAll("\\", "/")} › ${path || "(root)"}: ${message}`);
}

function formatPath(path: ReadonlyArray<PropertyKey>): string {
  return path.reduce<string>((out, part) => (typeof part === "number" ? `${out}[${part}]` : out ? `${out}.${String(part)}` : String(part)), "");
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf-8"));
  } catch (error) {
    fail(file, "", `cannot read JSON (${error instanceof Error ? error.message : String(error)})`);
    return undefined;
  }
}

function parseWith<T>(schema: ZodType<T>, file: string): T | undefined {
  const raw = readJson(file);
  if (raw === undefined) return undefined;
  const result = schema.safeParse(raw);
  if (result.success) return result.data;
  for (const issue of result.error.issues) fail(file, formatPath(issue.path), issue.message);
  return undefined;
}

/** Calls visit for every object that has a string "id", with its JSON path. */
function walkIds(node: unknown, path: string, visit: (id: string, path: string) => void) {
  if (Array.isArray(node)) {
    node.forEach((item, index) => walkIds(item, `${path}[${index}]`, visit));
  } else if (node && typeof node === "object") {
    const record = node as Record<string, unknown>;
    if (typeof record.id === "string") visit(record.id, path);
    for (const [key, value] of Object.entries(record)) walkIds(value, path ? `${path}.${key}` : key, visit);
  }
}

// Everything below is checked for every level (content/a1, content/a2 ...). Lessons of all levels go into one map, so notes and
// shared word spellings are checked across the levels; ids only have to be unique within their own level, because each
// level's cast lists the same returning characters (jonas, schulz ...).
const lessons = new Map<string, { file: string; lesson: Lesson }>();
const listedIds = new Map<string, string>(); // lesson id -> module id
const castIdsOf = new Map<string, Set<string>>(); // lesson id -> the speakers allowed in it (its level's cast)
const seenIdsOf = new Map<LevelId, Map<string, string>>(); // level -> (id -> "file › path")
const loaderSource = readFileSync(loaderFile, "utf-8");

function claimId(level: LevelId, file: string, id: string, path: string) {
  const seenIds = seenIdsOf.get(level) ?? new Map<string, string>();
  seenIdsOf.set(level, seenIds);
  const here = `${relative(root, file).replaceAll("\\", "/")} › ${path}`;
  const first = seenIds.get(id);
  if (first) fail(file, path, `id "${id}" is already used at ${first}`);
  else seenIds.set(id, here);
}

let moduleCount = 0;
let characterCount = 0;
for (const level of LEVEL_IDS) {
  const courseDir = join(root, "content", level);
  const lessonsDir = join(courseDir, "lessons");

  // ---- cast and course ----
  const castFile = join(courseDir, "cast.json");
  const courseFile = join(courseDir, "course.json");
  const cast = parseWith(Cast, castFile);
  const course = parseWith(Course, courseFile);
  const castIds = new Set<string>(cast?.characters.map((c) => c.id));
  moduleCount += course?.modules.length ?? 0;
  characterCount += cast?.characters.length ?? 0;
  if (course && course.id !== level) fail(courseFile, "id", `must be "${level}", the name of its folder`);
  if (cast && !castIds.has(cast.lead)) fail(castFile, "lead", `"${cast.lead}" is not in this level's cast`);
  course?.modules.forEach((module, m) => {
    if (levelOf(module.id) !== level) fail(courseFile, `modules[${m}].id`, `"${module.id}" must start with "${level}-"`);
  });

  // ---- lessons ----
  const lessonFiles = existsSync(lessonsDir)
    ? readdirSync(lessonsDir)
        .filter((name) => name.endsWith(".json"))
        .sort()
    : [];
  const levelLessons = new Map<string, { file: string; lesson: Lesson }>();
  for (const name of lessonFiles) {
    const file = join(lessonsDir, name);
    const lesson = parseWith(Lesson, file);
    if (!lesson) continue;
    if (`${lesson.id}.json` !== name) fail(file, "id", `"${lesson.id}" must match the file name ${name}`);
    if (levelOf(lesson.id) !== level) fail(file, "id", `"${lesson.id}" must start with "${level}-" to live in content/${level}`);
    levelLessons.set(lesson.id, { file, lesson });
    lessons.set(lesson.id, { file, lesson });
    castIdsOf.set(lesson.id, castIds);
  }

  // every lesson in course.json has a file, and every file is in course.json
  course?.modules.forEach((module, m) => {
    module.lessonIds.forEach((lessonId, l) => {
      const where = `modules[${m}].lessonIds[${l}]`;
      if (listedIds.has(lessonId)) fail(courseFile, where, `"${lessonId}" is listed twice`);
      listedIds.set(lessonId, module.id);
      if (!lessonFiles.includes(`${lessonId}.json`)) fail(courseFile, where, `no file content/${level}/lessons/${lessonId}.json`);
    });
  });
  if (course) {
    for (const { file, lesson } of levelLessons.values()) {
      if (!listedIds.has(lesson.id)) fail(file, "id", `"${lesson.id}" is not listed in course.json`);
      else if (listedIds.get(lesson.id) !== lesson.module) fail(file, "module", `course.json lists it under ${listedIds.get(lesson.id)}, not ${lesson.module}`);
    }
  }

  // the loader imports every lesson file
  for (const name of lessonFiles) {
    if (!loaderSource.includes(`${level}/lessons/${name}`)) fail(loaderFile, "LESSON_FILES", `${name} is not imported in lib/content/load.ts`);
  }

  // ids unique across the level (word ids are shared between lessons, so only checked per lesson)
  if (cast) walkIds(cast, "", (id, path) => claimId(level, castFile, id, path));
  if (course) walkIds(course, "", (id, path) => claimId(level, courseFile, id, path));
}

const wordSpelling = new Map<string, { de: string; where: string }>();

// Photos used by lessons, and the ones only the /dev/a2-steps preview uses (content/dev/a2-steps-preview.json), which count as used.
const usedPictures = new Map<string, { file: string; path: string }>();
function usePicture(id: string, file: string, path: string) {
  if (!usedPictures.has(id)) usedPictures.set(id, { file, path });
}
const previewFile = join(root, "content", "dev", "a2-steps-preview.json");
const preview = existsSync(previewFile) ? parseWith(Lesson, previewFile) : undefined;
const PREVIEW_PICTURES = new Set<string>(
  (preview?.steps ?? []).flatMap((step) => [step.type === "exercise" && step.source.kind === "sign" ? step.source.picture : "", step.type === "yourTurn" ? (step.picture?.id ?? "") : ""]).filter(Boolean),
);
PREVIEW_PICTURES.forEach((id) => usePicture(id, previewFile, "steps"));
const levelWordIds: Record<string, Set<string>> = { a1: new Set(), a2: new Set() }; // each word list covers its own level's lesson words

for (const { file, lesson } of lessons.values()) {
  const level = levelOf(lesson.id) ?? DEFAULT_LEVEL;
  const castIds = castIdsOf.get(lesson.id) ?? new Set<string>();
  lesson.words.forEach((word) => levelWordIds[level]?.add(word.id));
  const raw = readJson(file) as Record<string, unknown>;
  const { words, ...rest } = raw;
  // Board item ids are local to one board (checked by validateBoard), so they stay out of the course-wide id check.
  for (const step of (rest.steps as Record<string, unknown>[]) ?? []) delete step.board;
  walkIds(rest, "", (id, path) => claimId(level, file, id, path));

  const wordIds = new Set<string>();
  lesson.words.forEach((word, w) => {
    if (wordIds.has(word.id)) fail(file, `words[${w}].id`, `word id "${word.id}" is used twice in this lesson`);
    wordIds.add(word.id);
    const known = wordSpelling.get(word.id);
    if (known && known.de !== word.de) fail(file, `words[${w}].de`, `"${word.id}" is "${word.de}" here but "${known.de}" in ${known.where}`);
    else if (!known) wordSpelling.set(word.id, { de: word.de, where: relative(root, file).replaceAll("\\", "/") });
  });
  void words;

  const stepIds = new Set(lesson.steps.map((step) => step.id));

  // dependsOn and scoreBands.revisit point at real ids
  lesson.dependsOn.forEach((dep, d) => {
    if (!listedIds.has(dep) && !lessons.has(dep)) fail(file, `dependsOn[${d}]`, `"${dep}" is not a lesson in the course`);
  });
  lesson.scoreBands.forEach((band, b) => {
    if (band.revisit && !stepIds.has(band.revisit)) fail(file, `scoreBands[${b}].revisit`, `"${band.revisit}" is not a step id in this lesson`);
  });

  // score bands start at 0 and rise
  if (lesson.scoreBands[0].min !== 0) fail(file, "scoreBands[0].min", "the first score band must start at 0");
  lesson.scoreBands.forEach((band, b) => {
    if (b > 0 && band.min <= lesson.scoreBands[b - 1].min) fail(file, `scoreBands[${b}].min`, "score bands must be in ascending order");
  });

  // A speaker is a cast member, the narrator, or a walk-on ("extra"), which must be named on the line.
  const checkSpeaker = (who: string, path: string, line?: { name?: string }) => {
    if (who === "extra") {
      if (!line?.name) fail(file, path.replace(/.who$/, ".name"), "a walk-on (who: \"extra\") needs a name, such as \"Seller\"");
    } else if (who !== "narrator" && !castIds.has(who as never)) fail(file, path, `speaker "${who}" is not in cast.json`);
  };

  // A written text (PRD 8.9): the writer and every chat sender are speakers of this level; a ticked box is one of its options.
  function checkWritten(written: Written, path: string) {
    if (written.format === "chat") written.messages.forEach((message, i) => checkSpeaker(message.who, `${path}.messages[${i}].who`, message));
    else if (written.format !== "screen" && written.who !== "narrator") checkSpeaker(written.who, `${path}.who`);
    if (written.format === "form") {
      written.choices.forEach((choice, i) => {
        if (choice.chosen >= choice.options.length) fail(file, `${path}.choices[${i}].chosen`, `${choice.chosen} is outside the ${choice.options.length} options`);
      });
    }
  }

  lesson.steps.forEach((step, s) => {
    const at = `steps[${s}]`;
    if (step.type === "dialogue") {
      step.moments.forEach((moment, m) => {
        moment.lines.forEach((line, l) => checkSpeaker(line.who, `${at}.moments[${m}].lines[${l}].who`, line));
        if (moment.lines.length === 0 && !moment.written) fail(file, `${at}.moments[${m}]`, "a moment needs lines, a written text, or both");
        if (moment.written) checkWritten(moment.written, `${at}.moments[${m}].written`);
        moment.collects.forEach((wordId, c) => {
          if (!wordIds.has(wordId)) fail(file, `${at}.moments[${m}].collects[${c}]`, `"${wordId}" is not in this lesson's words`);
        });
      });
    } else if (step.type === "explore") {
      if (step.body.widget === "items") {
        step.body.items.forEach((item, i) => {
          if (item.who) checkSpeaker(item.who, `${at}.body.items[${i}].who`);
          if (item.line) checkSpeaker(item.line.who, `${at}.body.items[${i}].line.who`, item.line);
        });
      } else if (step.body.widget === "timeSlider") {
        const slider = step.body;
        if (slider.who) checkSpeaker(slider.who, `${at}.body.who`);
        slider.presets?.forEach((preset, i) => {
          if (preset.hour < slider.from || preset.hour > slider.to) fail(file, `${at}.body.presets[${i}].hour`, `hour ${preset.hour} is outside the slider (${slider.from} to ${slider.to})`);
        });
      } else if (step.body.widget === "map") {
        step.body.pins.forEach((pin, i) => {
          if (pin.line) checkSpeaker(pin.line.who, `${at}.body.pins[${i}].line.who`, pin.line);
        });
      }
    } else if (step.type === "flipCards") {
      step.cards.forEach((card, c) => {
        if (card.wordId && !wordIds.has(card.wordId)) fail(file, `${at}.cards[${c}].wordId`, `"${card.wordId}" is not in this lesson's words`);
      });
    } else if (step.type === "mistakes") {
      step.items.forEach((item, i) => {
        checkSpeaker(item.said.who, `${at}.items[${i}].said.who`, item.said);
        checkSpeaker(item.reply.who, `${at}.items[${i}].reply.who`, item.reply);
      });
    } else if (step.type === "walkthrough") {
      if (step.board) {
        for (const problem of validateBoard(step.board, step.moves.map((move) => move.id))) fail(file, `${at}.board.${problem.path}`, problem.message);
      }
      step.moves.forEach((move, m) => {
        if (move.kind === "try" && move.answer >= move.options.length) fail(file, `${at}.moves[${m}].answer`, `answer ${move.answer} is outside the ${move.options.length} options`);
      });
    } else if (step.type === "quiz" || step.type === "practice") {
      step.questions.forEach((question, q) => {
        const qAt = `${at}.questions[${q}]`;
        if (question.kind === "choice" || question.kind === "listen") {
          if (question.answer >= question.options.length) fail(file, `${qAt}.answer`, `answer ${question.answer} is outside the ${question.options.length} options`);
        } else if (question.kind === "order") {
          const n = question.tokens.length;
          const sorted = [...question.answer].sort((a, b) => a - b);
          if (sorted.length !== n || sorted.some((value, i) => value !== i)) fail(file, `${qAt}.answer`, `answer must use each token index 0 to ${n - 1} exactly once`);
          // The words are shown as listed, so a list already in the right order would give the answer away.
          if (question.answer.every((value, i) => value === i)) fail(file, `${qAt}.tokens`, "list the words scrambled: they are shown in this order");
        }
      });
    } else if (step.type === "exercise") {
      if (step.source.kind === "listen") step.source.lines.forEach((line, l) => checkSpeaker(line.who, `${at}.source.lines[${l}].who`, line));
      if (step.source.kind === "sign") usePicture(step.source.picture, file, `${at}.source.picture`);
      if (step.source.kind === "written") checkWritten(step.source.written, `${at}.source.written`);
      step.questions.forEach((question, q) => {
        if (question.kind !== "choice") return;
        const qAt = `${at}.questions[${q}]`;
        if (question.answer >= question.options.length) fail(file, `${qAt}.answer`, `answer ${question.answer} is outside the ${question.options.length} options`);
        if (question.whyNot && question.whyNot.length !== question.options.length) fail(file, `${qAt}.whyNot`, "needs one line per option (empty for the right one)");
      });
    } else if (step.type === "yourTurn") {
      if (step.model.who !== "narrator") checkSpeaker(step.model.who, `${at}.model.who`);
      if (step.model.lines.length === 0 && !step.model.written) fail(file, `${at}.model`, "a model answer needs lines or a written text");
      if (step.model.written) checkWritten(step.model.written, `${at}.model.written`);
      if (step.wordTarget && step.wordTarget.min > step.wordTarget.max) fail(file, `${at}.wordTarget`, "min must not be more than max");
      if (step.picture) usePicture(step.picture.id, file, `${at}.picture.id`);
      if (step.skill === "bild" && !step.picture) fail(file, `${at}.picture`, "a Bild beschreiben step needs a photo");
      const spotIds = new Set<string>();
      step.picture?.spots.forEach((spot, i) => {
        if (spotIds.has(spot.id)) fail(file, `${at}.picture.spots[${i}].id`, `spot id "${spot.id}" is used twice`);
        spotIds.add(spot.id);
      });
    }
  });
}

// Photos (PRD 8.17): every photo a lesson uses is in content/pictures.json with an allowed licence (the schema checks it), its
// file exists in public/ and is under 200 KB, and no listed photo is left unused.
const picturesFile = join(root, "content", "pictures.json");
const pictures = parseWith(Pictures, picturesFile);
const pictureIds = new Set<string>();
pictures?.pictures.forEach((picture, p) => {
  if (pictureIds.has(picture.id)) fail(picturesFile, `pictures[${p}].id`, `"${picture.id}" is listed twice`);
  pictureIds.add(picture.id);
  const path = join(root, "public", picture.file);
  if (!existsSync(path)) fail(picturesFile, `pictures[${p}].file`, `no file public${picture.file}`);
  else if (statSync(path).size > 200 * 1024) fail(picturesFile, `pictures[${p}].file`, `public${picture.file} is over 200 KB`);
});
for (const [id, where] of usedPictures) {
  if (!pictureIds.has(id)) fail(where.file, where.path, `photo "${id}" is not in content/pictures.json (npm run photo:add)`);
}
for (const id of pictureIds) {
  if (!usedPictures.has(id) && !PREVIEW_PICTURES.has(id)) fail(picturesFile, "pictures", `photo "${id}" is not used by any lesson`);
}

// Curated notes: one per lesson, every one with example sentences (the quizzes from notes need them).
const notesDir = join(root, "content", "notes");
const noteOf = new Map<string, string>();
for (const name of readdirSync(notesDir).filter((file) => file.endsWith(".json"))) {
  const file = join(notesDir, name);
  const note = parseWith(seedNoteSchema, file);
  if (!note) continue;
  if (note.key !== name.replace(/\.json$/, "")) fail(file, "key", `must match the file name ("${name.replace(/\.json$/, "")}")`);
  // A general note (no lessonId) belongs to no lesson; every lesson still has exactly one note of its own.
  if (note.lessonId) {
    if (!lessons.has(note.lessonId)) fail(file, "lessonId", `"${note.lessonId}" is not a lesson`);
    if (noteOf.has(note.lessonId)) fail(file, "lessonId", `lesson ${note.lessonId} already has a note (${noteOf.get(note.lessonId)})`);
    noteOf.set(note.lessonId, name);
  }
  if (note.examples.length < 3) fail(file, "examples", "needs at least 3 example sentences, so the note can be quizzed");
  if (note.tags.length === 0) fail(file, "tags", "needs at least one tag");
}
for (const id of lessons.keys()) {
  if (!noteOf.has(id)) fail(notesDir, "", `lesson ${id} has no note`);
}

// The word lists (content/a1/vocabulary.json, content/a2/vocabulary.json): every lesson word of the level is in the list of its
// level or an earlier one, ids are unique across the lists, and every word points to a real entry.
const listIdsByLevel: Record<string, Set<string>> = {};
const listIds = new Set<string>();
for (const listLevel of ["a1", "a2"]) {
  const levelDir = join(root, "content", listLevel);
  const vocabularyFile = join(levelDir, "vocabulary.json");
  const vocabulary = existsSync(vocabularyFile) ? parseWith(Vocabulary, vocabularyFile) : undefined;
  if (!vocabulary) continue;
  const levelName = listLevel.toUpperCase();
  const ownIds = new Set<string>();
  listIdsByLevel[listLevel] = ownIds;
  vocabulary.items.forEach((item, i) => {
    if (listIds.has(item.id)) fail(vocabularyFile, `items[${i}].id`, `"${item.id}" is used twice`);
    listIds.add(item.id);
    ownIds.add(item.id);
    if (item.firstLesson && !lessons.has(item.firstLesson)) fail(vocabularyFile, `items[${i}].firstLesson`, `"${item.firstLesson}" is not a lesson`);
    if (item.kind === "word") {
      const entries = vocabulary.spellings[item.spelling!];
      if (!entries?.some((entry) => entry.lemma === item.entry!.lemma && entry.partOfSpeech === item.entry!.partOfSpeech)) {
        fail(vocabularyFile, `items[${i}].entry`, `no entry ${item.entry!.lemma} (${item.entry!.partOfSpeech}) under "${item.spelling}"`);
      }
    }
  });
  for (const id of levelWordIds[listLevel]) {
    if (!listIds.has(id)) fail(vocabularyFile, "items", `lesson word "${id}" is not in the ${levelName} word list (VOCAB_LEVEL=${listLevel} npm run vocab)`);
  }

  // The quiz's fill-the-gap questions: one per list word at most, each passing the same checks as when it was made.
  const gapsFile = join(levelDir, "vocabulary-gaps.json");
  const gaps = existsSync(gapsFile) ? parseWith(VocabularyGaps, gapsFile) : undefined;
  for (const [id, gap] of Object.entries(gaps?.gaps ?? {})) {
    const item = vocabulary.items.find((candidate) => candidate.id === id);
    const entry = item?.entry && vocabulary.spellings[item.spelling!]?.find((e) => e.lemma === item.entry!.lemma && e.partOfSpeech === item.entry!.partOfSpeech);
    if (!entry) {
      fail(gapsFile, `gaps.${id}`, `is not a word of the ${levelName} word list`);
      continue;
    }
    for (const problem of checkGap(gap, entry)) fail(gapsFile, `gaps.${id}`, problem);
  }
}

if (errors.length > 0) {
  process.stderr.write(`${errors.join("\n")}\n\n${errors.length} content error${errors.length === 1 ? "" : "s"}.\n`);
  process.exit(1);
}
process.stdout.write(`Content OK: ${lessons.size} lesson${lessons.size === 1 ? "" : "s"}, ${moduleCount} modules, ${characterCount} characters.\n`);
