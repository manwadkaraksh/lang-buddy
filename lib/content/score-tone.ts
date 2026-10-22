export type ScoreTone = "low" | "average" | "high";

export type ScoreMessage = {
  tone: ScoreTone;
  /** German heading on the Done screen. */
  heading: string;
  /** English sentence under "You got N of M": motivating, encouraging or praising. */
  message: string;
};

// Shares of questions right. Below LOW_BELOW is "low", from HIGH_FROM up is "high", the rest is "average".
// For an 8-question quiz: 0 to 3 is low, 4 to 6 is average, 7 and 8 are high.
export const LOW_BELOW = 0.5;
export const HIGH_FROM = 0.85;

const MESSAGES: Record<ScoreTone, Omit<ScoreMessage, "tone">> = {
  low: {
    heading: "Weiter so!",
    message: "Every learner starts here, and a first try is how it sticks. Replay the scene, then take the quiz again. You'll get there.",
  },
  average: {
    heading: "Gut gemacht!",
    message: "Good progress. You've got the main ideas. A quick look at the ones you missed will lock them in.",
  },
  high: {
    heading: "Super gemacht!",
    message: "Excellent work! You know this lesson really well. Time to try it on real people.",
  },
};

/** Picks the Done screen's tone from the score. With no questions there is nothing to grade, so it praises. */
export function scoreMessage(score: number, total: number): ScoreMessage {
  const share = total > 0 ? score / total : 1;
  const tone: ScoreTone = share < LOW_BELOW ? "low" : share >= HIGH_FROM ? "high" : "average";
  return { tone, ...MESSAGES[tone] };
}
