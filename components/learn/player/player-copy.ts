import type { PlayerState } from "@/lib/content/player-reducer";
import type { Lesson, Step } from "@/lib/content/schema";

/** The label on the one filled button, by what it does next. */
export function continueLabel(lesson: Lesson, state: PlayerState): string {
  const step = lesson.steps[state.stepIndex];
  if (!step) return "Continue";
  if (step.type === "cast") return "Start the story";
  if (step.type === "dialogue" && (state.momentIndex[step.id] ?? 0) < step.moments.length - 1) return "Next moment";
  if (step.type === "quiz") {
    return state.quizIndex < step.questions.length - 1 ? "Next question" : "See my results";
  }
  if (lesson.steps[state.stepIndex + 1]?.type === "quiz") return "Start the quiz";
  return "Continue";
}

/**
 * A short suggestion at the top of a step, under its title (never in the footer: on a phone it cost a row of height). Hints suggest, they
 * never gate. Empty when the step needs none: the common-slips step already says it in its intro, and a quiz question explains itself.
 */
export function stepHint(lesson: Lesson, step: Step): string {
  switch (step.type) {
    case "cast":
      return `Takes about ${lesson.minutes} minutes`;
    case "dialogue":
      return "Read each moment, then go on";
    case "explore":
      if (step.body.widget === "timeSlider") return "Drag the slider";
      if (step.body.widget === "map") return `Tap all ${step.body.pins.length} pins`;
      return "";
    case "flipCards":
      return "Tap a card to flip it";
    case "walkthrough":
      return "Take it one move at a time";
    case "exercise":
      if (step.source.kind === "listen") return "Listen first, then answer";
      if (step.source.kind === "written") return `Read the ${WRITTEN_NOUN[step.source.written.format]}, then answer`;
      return step.source.kind === "sign" ? "Read the sign, then answer" : "Read the text, then answer";
    case "yourTurn":
      if (step.skill === "bild") return step.picture ? `Tap the ${step.picture.spots.length} numbers on the photo, then describe it` : "Describe the picture, then compare";
      return step.skill === "schreiben" ? "Write your answer, then compare it with the model" : "Say your answer out loud, then compare it with the model";
    case "practice":
      return "Practice only: it doesn't count towards your score";
    case "mistakes":
    case "fact":
    case "quiz":
      return "";
  }
}

const WRITTEN_NOUN = { email: "email", letter: "letter", note: "note", card: "card", form: "form", screen: "display", chat: "messages" } as const;

const SKILL_LABELS = { hoeren: "Hören", lesen: "Lesen", schreiben: "Schreiben", sprechen: "Sprechen", bild: "Bild beschreiben" } as const;

/** The small label over an A2 skills step: "Lesen · Teil 4", or the skill alone. German, as in the exam. */
export function skillLabel(skill: keyof typeof SKILL_LABELS, part?: string): string {
  return part ? `${SKILL_LABELS[skill]} · ${part}` : SKILL_LABELS[skill];
}
