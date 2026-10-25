import { describe, expect, it } from "vitest";
import { MAX_WAV_BYTES, MONTHLY_SECONDS_CEILING, SAMPLE_RATE, TRIES_PER_HOUR } from "@/lib/speech/config";
import { decideLimits, monthStartIso } from "@/lib/speech/limits";
import { NAMES, speechMessage, toSpeechResult, wordsToWorkOn, wordStatus, type AzureAssessment } from "@/lib/speech/result";
import { encodeWav, readWavInfo } from "@/lib/speech/wav";

// Real answers from Azure for German, recorded while planning (a synthetic voice reading "Guten Morgen, ich heiße Maya.").
const READ_WELL: AzureAssessment = {
  RecognitionStatus: "Success",
  NBest: [
    {
      Display: "Guten Morgen, ich heiße Maya.",
      AccuracyScore: 74,
      FluencyScore: 99,
      CompletenessScore: 80,
      PronScore: 80.2,
      Words: [
        { Word: "Guten", AccuracyScore: 82, ErrorType: "None" },
        { Word: "Morgen", AccuracyScore: 70, ErrorType: "None" },
        { Word: "ich", AccuracyScore: 97, ErrorType: "None" },
        { Word: "heiße", AccuracyScore: 97, ErrorType: "None" },
        { Word: "Maya", AccuracyScore: 23, ErrorType: "Mispronunciation" },
      ],
    },
  ],
};
const SKIPPED_A_WORD: AzureAssessment = {
  RecognitionStatus: "Success",
  NBest: [
    {
      Display: "Guten Morgen, ich heiße Maya.",
      AccuracyScore: 61,
      FluencyScore: 99,
      CompletenessScore: 67,
      PronScore: 69.8,
      Words: [
        { Word: "Guten", AccuracyScore: 82, ErrorType: "None" },
        { Word: "ich", AccuracyScore: 97, ErrorType: "None" },
        { Word: "Maya", AccuracyScore: 21, ErrorType: "Mispronunciation" },
        { Word: "Brooks", AccuracyScore: 0, ErrorType: "Omission" },
      ],
    },
  ],
};

describe("the recording file", () => {
  it("wraps samples as a 16 kHz mono 16-bit WAV that the server can read back", () => {
    const wav = encodeWav(new Float32Array(SAMPLE_RATE * 2)); // two seconds of silence
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(wav.length).toBe(44 + SAMPLE_RATE * 2 * 2);
    expect(readWavInfo(wav)?.seconds).toBeCloseTo(2, 5);
  });

  it("clips loud samples instead of wrapping them", () => {
    const wav = encodeWav(new Float32Array([2, -2, 0.5]));
    const view = new DataView(wav.buffer);
    expect(view.getInt16(44, true)).toBe(0x7fff);
    expect(view.getInt16(46, true)).toBe(-0x8000);
    expect(view.getInt16(48, true)).toBe(Math.floor(0.5 * 0x7fff));
  });

  it("refuses anything that is not what the browser sends", () => {
    expect(readWavInfo(new Uint8Array(10))).toBeNull();
    expect(readWavInfo(new Uint8Array(100))).toBeNull(); // no RIFF header
    expect(readWavInfo(encodeWav(new Float32Array(0)))).toBeNull(); // nothing recorded
    expect(readWavInfo(encodeWav(new Float32Array(100), 44100))).toBeNull(); // wrong sample rate
    const truncated = encodeWav(new Float32Array(1000)).slice(0, 500);
    expect(readWavInfo(truncated)).toBeNull(); // the header promises more audio than the file has
  });

  it("allows a 15 second recording and no more", () => {
    expect(encodeWav(new Float32Array(SAMPLE_RATE * 15)).length).toBeLessThanOrEqual(MAX_WAV_BYTES);
    expect(encodeWav(new Float32Array(SAMPLE_RATE * 17)).length).toBeGreaterThan(MAX_WAV_BYTES);
  });
});

describe("Azure's answer for German", () => {
  it("keeps the scores and one status per word, and never shows a cast name as a mistake", () => {
    const result = toSpeechResult(READ_WELL)!;
    expect(result).toMatchObject({ pron: 80, accuracy: 74, fluency: 99, completeness: 80 });
    expect(result.words.map((w) => w.status)).toEqual(["good", "almost", "good", "good", "good"]); // Maya is a name: not a mistake
    expect(NAMES.has("maya")).toBe(true);
  });

  it("marks a skipped word as missing, and lists the words to work on", () => {
    const result = toSpeechResult(SKIPPED_A_WORD)!;
    expect(result.words.find((w) => w.word === "Brooks")?.status).toBe("missing");
    expect(wordsToWorkOn(result).map((w) => w.word)).toEqual(["Brooks"]);
  });

  it("gives a word below 60 or a mispronunciation the work-on status, and an extra word its own", () => {
    expect(wordStatus("None", 59, false)).toBe("work");
    expect(wordStatus("Mispronunciation", 75, false)).toBe("work");
    expect(wordStatus("None", 60, false)).toBe("almost");
    expect(wordStatus("None", 80, false)).toBe("good");
    expect(wordStatus("Insertion", 0, false)).toBe("extra");
    expect(wordStatus("Omission", 0, true)).toBe("missing");
  });

  it("returns nothing when Azure heard no speech", () => {
    expect(toSpeechResult({ RecognitionStatus: "InitialSilenceTimeout" })).toBeNull();
    expect(toSpeechResult({ RecognitionStatus: "NoMatch" })).toBeNull();
    expect(toSpeechResult({ RecognitionStatus: "Success", NBest: [] })).toBeNull();
    // Real silence, as Azure sends it: a success whose text is only a full stop. Say "I heard nothing", never "needs work".
    const silence: AzureAssessment = { RecognitionStatus: "Success", NBest: [{ Display: ".", Lexical: ".", AccuracyScore: 0, FluencyScore: 0, CompletenessScore: 0, PronScore: 0, Words: [{ Word: "Moin", AccuracyScore: 0, ErrorType: "Omission" }] }] };
    expect(toSpeechResult(silence)).toBeNull();
    // A wrong sentence is real speech and still gets a score (Azure's answer when "Moin! Gut geschlafen?" was said for "Danke, gut. Und dir?").
    const wrong: AzureAssessment = { RecognitionStatus: "Success", NBest: [{ Display: "Und gut, gut.", AccuracyScore: 22, FluencyScore: 0, CompletenessScore: 25, PronScore: 9.4, Words: [{ Word: "Und", AccuracyScore: 12, ErrorType: "Insertion" }, { Word: "Danke", AccuracyScore: 0, ErrorType: "Omission" }] }] };
    expect(toSpeechResult(wrong)?.pron).toBe(9);
    expect(toSpeechResult(wrong)?.words.map((w) => w.status)).toEqual(["extra", "missing"]);
  });
});

describe("the heading above the score", () => {
  const good = { word: "a", score: 90, status: "good" as const };
  const base = { accuracy: 0, fluency: 0, completeness: 0, heard: "" };
  const sentence = (pron: number) => ({ ...base, pron, words: [good, { ...good, word: "b" }] });

  it("is encouraging, and set low for a beginner", () => {
    expect(speechMessage(sentence(80)).tone).toBe("good");
    expect(speechMessage(sentence(75)).tone).toBe("good");
    expect(speechMessage(sentence(60)).tone).toBe("almost");
    expect(speechMessage(sentence(49)).tone).toBe("again");
    expect(speechMessage(sentence(49)).heading).toBe("Noch einmal?");
  });

  it("uses the accuracy for a single word, where fluency means nothing", () => {
    const one = { ...base, pron: 10, accuracy: 90, words: [{ ...good, word: "Wasser" }] };
    expect(speechMessage(one).tone).toBe("good");
  });
});

describe("the limits", () => {
  it("allows a try, stops the learner at their hourly limit, and rests for everyone at the monthly ceiling", () => {
    expect(decideLimits({ triesLastHour: 0, secondsThisMonth: 0, seconds: 6 })).toBe("ok");
    expect(decideLimits({ triesLastHour: TRIES_PER_HOUR - 1, secondsThisMonth: 0, seconds: 6 })).toBe("ok");
    expect(decideLimits({ triesLastHour: TRIES_PER_HOUR, secondsThisMonth: 0, seconds: 6 })).toBe("too_many");
    expect(decideLimits({ triesLastHour: 0, secondsThisMonth: MONTHLY_SECONDS_CEILING - 5, seconds: 6 })).toBe("resting");
    expect(decideLimits({ triesLastHour: 0, secondsThisMonth: MONTHLY_SECONDS_CEILING - 6, seconds: 6 })).toBe("ok");
  });

  it("keeps the monthly ceiling under Azure's free 5 hours, and starts a month on the first at midnight UTC", () => {
    expect(MONTHLY_SECONDS_CEILING).toBeLessThan(5 * 3600);
    expect(monthStartIso(new Date("2026-10-25T13:45:00Z"))).toBe("2026-10-01T00:00:00.000Z");
    expect(monthStartIso(new Date("2026-12-31T23:59:59Z"))).toBe("2026-12-01T00:00:00.000Z");
  });
});
