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
export const NAMES = new Set(["maya", "jonas", "lena", "sophie", "schulz", "öztürk", "brooks", "ali", "priya", "nair", "brandt", "carlos", "aylin", "amma", "stefan", "krüger", "ute", "maier", "kowalski"]);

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

/**
 * Returns null when Azure heard no speech at all. Silence comes back as a success whose recognised text is only a full stop
 * (and zero for every word); a wrong sentence comes back as real words, so it still gets a score.
 */
export function toSpeechResult(azure: AzureAssessment): SpeechResult | null {
  const best = azure.NBest?.[0];
  if (azure.RecognitionStatus !== "Success" || !best) return null;
  const round = (value: number | undefined) => Math.round(value ?? 0);
  if (!/\p{L}/u.test(best.Display ?? best.Lexical ?? "")) return null;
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

/** The one number shown as the score: the overall score, or the accuracy for a single word, where fluency means nothing. */
export function overallScore(result: SpeechResult): number {
  return result.words.length <= 1 ? result.accuracy : result.pron;
}

/**
 * The heading above the numbers. The bands are set low on purpose: a beginner's first tries rarely reach 80, and the numbers
 * are for them to watch over time.
 */
export function speechMessageForScore(score: number): SpeechMessage {
  const tone: SpeechTone = score >= 75 ? "good" : score >= 50 ? "almost" : "again";
  return { tone, ...MESSAGES[tone] };
}

export function speechMessage(result: SpeechResult): SpeechMessage {
  return speechMessageForScore(overallScore(result));
}

/** The words worth another try (not good, not a name). */
export function wordsToWorkOn(result: SpeechResult): WordResult[] {
  return result.words.filter((word) => word.status === "work" || word.status === "missing");
}
