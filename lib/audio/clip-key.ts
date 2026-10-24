import { createHash } from "node:crypto";
import { deliveryFor, voiceFor, type Delivery, type Speaker } from "@/lib/audio/voices";

/** Extra spaces and line breaks do not change how a sentence sounds, so they do not make a new clip. */
export function normalizeClipText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** The cache key: the voice plus the text. The same sentence in two voices (or two deliveries) is two clips (PRD 8.10). */
export function clipHash(voice: string, text: string, delivery?: Delivery): string {
  // A clip with no delivery keeps the key it always had, so changing one character does not remake the others.
  const how = delivery ? `|${delivery.rate}|${delivery.pitch}` : "";
  return createHash("sha256").update(`${voice}${how}\n${normalizeClipText(text)}`).digest("hex");
}

/** The cache key for a text said by someone: the one place that joins their voice and delivery to the text. */
export function speakerClipHash(speaker: Speaker, text: string): string {
  return clipHash(voiceFor(speaker), text, deliveryFor(speaker));
}
