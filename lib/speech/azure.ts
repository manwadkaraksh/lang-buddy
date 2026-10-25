import { isSpeechConfigured } from "@/lib/audio/azure";
import type { AzureAssessment } from "@/lib/speech/result";

export class SpeechScoringError extends Error {}

/**
 * Scores one recording against the sentence it should be, with Azure's speech-to-text for short audio (German, word level,
 * with fluency and completeness). The key stays on the server; the audio is sent on and never kept.
 */
export async function assessPronunciation(wav: Uint8Array, referenceText: string): Promise<AzureAssessment> {
  if (!isSpeechConfigured()) throw new SpeechScoringError("Azure Speech is not configured");
  const header = Buffer.from(
    JSON.stringify({ ReferenceText: referenceText, GradingSystem: "HundredMark", Granularity: "Word", Dimension: "Comprehensive", EnableMiscue: true }),
  ).toString("base64");
  const response = await fetch(
    `https://${process.env.AZURE_SPEECH_REGION}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=de-DE&format=detailed`,
    {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY as string,
        "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000",
        "Pronunciation-Assessment": header,
        Accept: "application/json",
      },
      body: wav as BodyInit,
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!response.ok) throw new SpeechScoringError(`Azure Speech answered ${response.status}`);
  return (await response.json()) as AzureAssessment;
}
