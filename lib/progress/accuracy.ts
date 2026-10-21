import { MIN_ANSWERS_FOR_PERCENT } from "@/lib/progress/config";

export type AccuracyText = {
  /** Null while there are too few answers to call it a percentage. */
  percent: number | null;
  text: string;
  isEarly: boolean;
};

/** "67% · 16 of 24", or for a handful of answers just "3 of 4 answers right" (one answer would swing 0% to 100%). */
export function describeAccuracy(correct: number, attempts: number): AccuracyText {
  if (attempts < MIN_ANSWERS_FOR_PERCENT) {
    return { percent: null, text: `${correct} of ${attempts} ${attempts === 1 ? "answer" : "answers"} right`, isEarly: true };
  }
  const percent = Math.round((correct / attempts) * 100);
  return { percent, text: `${percent}% · ${correct} of ${attempts}`, isEarly: false };
}
