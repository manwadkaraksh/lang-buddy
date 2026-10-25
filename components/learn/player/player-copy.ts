import type { PlayerState } from "@/lib/content/player-reducer";
import type { Lesson } from "@/lib/content/schema";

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

/** A short suggestion beside the buttons. Hints suggest, they never gate. */
export function stepHint(lesson: Lesson, state: PlayerState): string {
  const step = lesson.steps[state.stepIndex];
  if (!step) return "";
  switch (step.type) {
    case "cast":
      return `Takes about ${lesson.minutes} minutes`;
    case "dialogue":
      return "Read each moment, then go on";
    case "explore":
      if (step.body.widget === "timeSlider") return "Drag the slider";
      if (step.body.widget === "map") return `Tap all ${step.body.pins.length} pins`;
      return "Tap to explore";
    case "flipCards":
      return "Tap a card to flip it";
    case "mistakes":
      return "Tap each scene";
    case "fact":
      return "";
    case "walkthrough":
      return "Take it one move at a time";
    case "quiz":
      return state.answers[step.questions[state.quizIndex].id] ? "" : "Pick an answer to go on";
  }
}
