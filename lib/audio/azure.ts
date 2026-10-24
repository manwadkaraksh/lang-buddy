import { AZURE_OUTPUT_FORMAT } from "@/lib/audio/config";
import { buildSsml } from "@/lib/audio/ssml";
import type { Delivery } from "@/lib/audio/voices";

export class SpeechUnavailableError extends Error {}

/** True when both Azure values are set, so the screens can stay quiet instead of failing. */
export function isSpeechConfigured(): boolean {
  return Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
}

/** One call to Azure's text-to-speech web API. Returns the mp3 bytes. The key stays on the server. */
export async function synthesize(text: string, voice: string, delivery?: Delivery): Promise<Uint8Array> {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) throw new SpeechUnavailableError("Azure Speech is not configured");

  const response = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": AZURE_OUTPUT_FORMAT,
      "User-Agent": "lang-buddy",
    },
    body: buildSsml(text, voice, delivery),
  });
  if (!response.ok) throw new SpeechUnavailableError(`Azure Speech answered ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}
