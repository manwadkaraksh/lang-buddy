import { normalizeClipText, speakerClipHash } from "@/lib/audio/clip-key";
import { speakerOfLine } from "@/lib/audio/speaker";
import type { Speaker } from "@/lib/audio/voices";
import type { Lesson } from "@/lib/content/schema";
import { voicedParts } from "@/lib/content/written";

type LessonData = Lesson;
type LineData = { de: string; who: string; look?: number; voice?: string };

export type CourseClip = { text: string; speaker: Speaker };

/**
 * Every German text in the course that has a Listen button, with who says it: lesson words, scene lines, "Watch out"
 * lines, explore lines, the clock greetings and map greetings (the lesson's speaker, else the narrator), and the
 * examples in the curated notes. Texts that would sound identical (same voice, same words) appear once.
 */
export function collectCourseClips(lessons: LessonData[], noteExamples: string[][]): CourseClip[] {
  const seen = new Set<string>();
  const clips: CourseClip[] = [];
  const add = (text: string | undefined, speaker: Speaker) => {
    if (!text || !normalizeClipText(text)) return;
    const key = speakerClipHash(speaker, text);
    if (seen.has(key)) return;
    seen.add(key);
    clips.push({ text: normalizeClipText(text), speaker });
  };
  const line = (item: LineData | undefined) => item && add(item.de, speakerOfLine(item));

  for (const lesson of lessons) {
    for (const word of lesson.words) add(word.de, { who: "narrator" });
    for (const step of lesson.steps) {
      if (step.type === "dialogue") {
        step.moments.forEach((moment) => {
          moment.lines.forEach((item) => !item.mistake && line(item));
          if (moment.written) voicedParts(moment.written).forEach((part) => add(part.text, part.speaker));
        });
      }
      if (step.type === "walkthrough") add(step.finish.de, { who: step.finish.who });
      if (step.type === "quiz" || step.type === "practice") {
        step.questions.forEach((question) => {
          if (question.kind === "listen") add(question.audio.text, { who: question.audio.who });
        });
      }
      if (step.type === "exercise" && step.source.kind === "listen") step.source.lines.forEach((item) => !item.mistake && line(item));
      if (step.type === "yourTurn") {
        step.model.lines.forEach((sentence) => add(sentence.de, { who: step.model.who }));
        if (step.model.written) voicedParts(step.model.written).forEach((part) => add(part.text, part.speaker));
        step.picture?.spots.forEach((spot) => add(spot.article ? `${spot.article} ${spot.de}` : spot.de, { who: "narrator" }));
      }
      if (step.type === "mistakes") {
        step.items.forEach((item) => {
          // The slip (said) is shown in the lesson but never voiced; only the reply is.
          line(item.reply);
        });
      }
      if (step.type === "explore" && step.body.widget === "items") {
        step.body.items.forEach((item) => {
          if (item.line) line(item.line);
          else if (item.listen) add(item.de, { who: item.who ?? "narrator" });
        });
      }
      if (step.type === "explore" && step.body.widget === "map") {
        step.body.pins.forEach((pin) => {
          line(pin.line);
          add(pin.hello, { who: "narrator" });
        });
      }
      if (step.type === "explore" && step.body.widget === "timeSlider") {
        const who = step.body.who ?? "narrator";
        step.body.bands.forEach((band) => add(band.de, { who }));
      }
    }
  }
  noteExamples.flat().forEach((german) => add(german, { who: "narrator" }));
  return clips;
}
