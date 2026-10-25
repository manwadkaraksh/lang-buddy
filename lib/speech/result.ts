import { WORD_GOOD_FROM, WORD_NEEDS_WORK_BELOW } from "@/lib/speech/config";

// Azure's answer for one try, turned into what the screen shows. German has no prosody or phoneme scores (PRD 8.11), so only
// accuracy, fluency, completeness, the overall score and one status per word are used.

export type WordStatus = "good" | "almost" | "work" | "missing" | "extra";

export type WordResult = { word: string; score: number; status: WordStatus };

export type SpeechResult = {
  /** Overall, 0 to 100. */
  pron: number;
  accuracy: number;
  fluency: number;
  completeness: number;
  words: WordResult[];
  /** What Azure heard, for a screen reader and for debugging. Never stored. */
  heard: string;
};

/** The story's names are scored but never shown as mistakes: a German voice says "Maya" differently from an English speaker. */
export const NAMES = new Set(["maya", "jonas", "lena", "sophie", "schulz", "öztürk", "brooks", "ali"]);

type AzureWord = { Word?: string; AccuracyScore?: number; ErrorType?: string };
type AzureBest = { Display?: string; Lexical?: string; AccuracyScore?: number; FluencyScore?: number; CompletenessScore?: number; PronScore?: number; Words?: AzureWord[] };
export type AzureAssessment = { RecognitionStatus?: string; NBest?: AzureBest[] };

export function wordStatus(errorType: string | undefined, score: number, isName: boolean): WordStatus {
  if (errorType === "Omission") return "missing";
  if (errorType === "Insertion") return "extra";
  if (isName) return "good";
  if (errorType === "Mispronunciation" || score < WORD_NEEDS_WORK_BELOW) return "work";
  return score >= WORD_GOOD_FROM ? "good" : "almost";
}

/** Returns null when Azure heard nothing it could score (no speech, or only silence, which comes back as zeros for every word). */
export function toSpeechResult(azure: AzureAssessment): SpeechResult | null {
  const best = azure.NBest?.[0];
  if (azure.RecognitionStatus !== "Success" || !best) return null;
  const round = (value: number | undefined) => Math.round(value ?? 0);
  const heardNothing = (best.Display ?? best.Lexical ?? "").trim() === "" || ((best.AccuracyScore ?? 0) === 0 && (best.CompletenessScore ?? 0) === 0);
  if (heardNothing) return null;
  const words = (best.Words ?? []).map((word): WordResult => {
    const text = word.Word ?? "";
    const score = round(word.AccuracyScore);
    return { word: text, score, status: wordStatus(word.ErrorType, score, NAMES.has(text.toLowerCase())) };
  });
  return {
    pron: round(best.PronScore),
    accuracy: round(best.AccuracyScore),
    fluency: round(best.FluencyScore),
    completeness: round(best.CompletenessScore),
    words,
    heard: best.Display ?? best.Lexical ?? "",
  };
}

export type SpeechTone = "again" | "almost" | "good";

export type SpeechMessage = { tone: SpeechTone; heading: string; message: string };

const MESSAGES: Record<SpeechTone, Omit<SpeechMessage, "tone">> = {
  good: { heading: "Klingt gut!", message: "That sounded clear. Say it once more to make it stick, or move on." },
  almost: { heading: "Fast!", message: "Nearly there. Listen once more, then try the words marked below." },
  again: { heading: "Noch einmal?", message: "Listen first, then say it slowly. Every try helps, and a score at this stage is normal." },
};

/**
 * The heading above the numbers. It follows the overall score (or the accuracy, for a single word, where fluency means nothing).
 * The bands are set low on purpose: a beginner's first tries rarely reach 80, and the numbers are for them to watch over time.
 */
export function speechMessage(result: SpeechResult): SpeechMessage {
  const score = result.words.length <= 1 ? result.accuracy : result.pron;
  const tone: SpeechTone = score >= 75 ? "good" : score >= 50 ? "almost" : "again";
  return { tone, ...MESSAGES[tone] };
}

/** The words worth another try (not good, not a name). */
export function wordsToWorkOn(result: SpeechResult): WordResult[] {
  return result.words.filter((word) => word.status === "work" || word.status === "missing");
}
