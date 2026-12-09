import type { Given } from "./check-answer";
import type { Lesson } from "./schema";

/**
 * All the lesson player's state in one place. `stepIndex === lesson.steps.length` is the Done screen.
 * The saved copy lives in lesson_progress: the player saves the step, each answer and the ticks, and `restore` puts a saved lesson back.
 */
export type PlayerState = {
  stepIndex: number;
  /** Item ids the learner has opened, by step id (characters, moments, pins, cards, mistake scenes). */
  explored: Record<string, string[]>;
  /** The open moment of each dialogue step, by step id. */
  momentIndex: Record<string, number>;
  quizIndex: number;
  answers: Record<string, Given>;
  tasksDone: boolean[];
  showEnglish: boolean;
  motion: "on" | "off";
};

export type PlayerAction =
  | { type: "continue" }
  | { type: "back" }
  | { type: "goToStep"; index: number }
  | { type: "explore"; stepId: string; itemId: string }
  | { type: "setMoment"; stepId: string; index: number }
  | { type: "answer"; questionId: string; given: Given }
  | { type: "toggleTask"; index: number }
  | { type: "toggleEnglish" }
  | { type: "toggleMotion" }
  | { type: "retakeQuiz" }
  | { type: "replayScene" }
  | { type: "retryAnswers"; questionIds: string[] }
  | { type: "restore"; stepIndex: number; answers: Record<string, Given>; tasksDone: boolean[] };

export function initialPlayerState(lesson: Lesson, startStep = 0): PlayerState {
  return {
    stepIndex: Math.min(Math.max(startStep, 0), lesson.steps.length),
    explored: {},
    momentIndex: {},
    quizIndex: 0,
    answers: {},
    tasksDone: lesson.task.checklist.map(() => false),
    showEnglish: true,
    motion: "on",
  };
}

export function playerReducer(state: PlayerState, action: PlayerAction, lesson: Lesson): PlayerState {
  const step = lesson.steps[state.stepIndex];
  switch (action.type) {
    case "continue": {
      if (!step) return state;
      if (step.type === "dialogue") {
        const moment = state.momentIndex[step.id] ?? 0;
        if (moment < step.moments.length - 1) return { ...state, momentIndex: { ...state.momentIndex, [step.id]: moment + 1 } };
      }
      if (step.type === "quiz" && state.quizIndex < step.questions.length - 1) return { ...state, quizIndex: state.quizIndex + 1 };
      return { ...state, stepIndex: state.stepIndex + 1 };
    }
    case "back": {
      if (step?.type === "dialogue") {
        const moment = state.momentIndex[step.id] ?? 0;
        if (moment > 0) return { ...state, momentIndex: { ...state.momentIndex, [step.id]: moment - 1 } };
      }
      if (step?.type === "quiz" && state.quizIndex > 0) return { ...state, quizIndex: state.quizIndex - 1 };
      return { ...state, stepIndex: Math.max(state.stepIndex - 1, 0) };
    }
    case "goToStep":
      return { ...state, stepIndex: Math.min(Math.max(action.index, 0), lesson.steps.length) };
    case "explore": {
      const seen = state.explored[action.stepId] ?? [];
      if (seen.includes(action.itemId)) return state;
      return { ...state, explored: { ...state.explored, [action.stepId]: [...seen, action.itemId] } };
    }
    case "setMoment":
      return { ...state, momentIndex: { ...state.momentIndex, [action.stepId]: action.index } };
    case "answer":
      if (state.answers[action.questionId]) return state; // an answer is locked once given
      return { ...state, answers: { ...state.answers, [action.questionId]: action.given } };
    case "toggleTask":
      return { ...state, tasksDone: state.tasksDone.map((done, i) => (i === action.index ? !done : done)) };
    case "toggleEnglish":
      return { ...state, showEnglish: !state.showEnglish };
    case "toggleMotion":
      return { ...state, motion: state.motion === "on" ? "off" : "on" };
    case "retakeQuiz": {
      const index = lesson.steps.findIndex((s) => s.type === "quiz");
      if (index < 0) return state;
      const quiz = lesson.steps[index];
      const ids = quiz.type === "quiz" ? quiz.questions.map((q) => q.id) : [];
      const answers = Object.fromEntries(Object.entries(state.answers).filter(([id]) => !ids.includes(id)));
      return { ...state, answers, quizIndex: 0, stepIndex: index };
    }
    case "retryAnswers":
      // Practice only: the missed questions are cleared so they can be answered again (the new answer is saved over the old one).
      return { ...state, answers: Object.fromEntries(Object.entries(state.answers).filter(([id]) => !action.questionIds.includes(id))) };
    case "restore": {
      const stepIndex = Math.min(Math.max(action.stepIndex, 0), lesson.steps.length);
      const target = lesson.steps[stepIndex];
      // Back on a quiz step, carry on at the first question not yet answered.
      const quizIndex = target?.type === "quiz" ? Math.max(0, target.questions.findIndex((q) => !action.answers[q.id])) : 0;
      return { ...state, stepIndex, answers: action.answers, tasksDone: lesson.task.checklist.map((_, i) => action.tasksDone[i] === true), quizIndex };
    }
    case "replayScene": {
      const index = lesson.steps.findIndex((s) => s.type === "dialogue");
      if (index < 0) return state;
      return { ...state, momentIndex: { ...state.momentIndex, [lesson.steps[index].id]: 0 }, stepIndex: index };
    }
  }
}

/** The quiz questions in lesson order (all quiz steps). */
export function allQuestions(lesson: Lesson) {
  return lesson.steps.flatMap((step) => (step.type === "quiz" ? step.questions : []));
}

/** Continue is disabled only while a quiz question is unanswered; exploring never blocks. */
export function canContinue(lesson: Lesson, state: PlayerState): boolean {
  const step = lesson.steps[state.stepIndex];
  if (step?.type !== "quiz") return true;
  return Boolean(state.answers[step.questions[state.quizIndex].id]);
}

/** How far the learner is through the current step, 0 to 1, for the progress bar. */
export function stepFraction(lesson: Lesson, state: PlayerState): number {
  const step = lesson.steps[state.stepIndex];
  if (!step) return 1;
  if (step.type === "dialogue") return ((state.momentIndex[step.id] ?? 0) + 1) / step.moments.length;
  if (step.type === "quiz") return step.questions.filter((q) => state.answers[q.id]).length / step.questions.length;
  return 0;
}
