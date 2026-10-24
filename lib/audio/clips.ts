import { normalizeClipText, speakerClipHash } from "@/lib/audio/clip-key";
import { deliveryFor, voiceFor, type Delivery, type Speaker } from "@/lib/audio/voices";

/** What the clip cache needs from storage. Real one: lib/audio/clip-store.ts. Tests pass a fake. */
export interface ClipStore {
  has(hash: string): Promise<boolean>;
  save(clip: { hash: string; voice: string; characters: number; audio: Uint8Array }): Promise<void>;
}

export type EnsuredClip = { hash: string; voice: string; characters: number; created: boolean };

/** Makes sure the clip exists. A clip that is already stored never calls Azure. */
export async function ensureClip(
  text: string,
  speaker: Speaker,
  store: ClipStore,
  synthesize: (text: string, voice: string, delivery?: Delivery) => Promise<Uint8Array>,
  /** Called only when a new clip is about to be made (the hourly limit lives here). */
  beforeCreate?: () => Promise<void>,
): Promise<EnsuredClip> {
  const clean = normalizeClipText(text);
  const voice = voiceFor(speaker);
  const hash = speakerClipHash(speaker, clean);
  const characters = clean.length;
  if (await store.has(hash)) return { hash, voice, characters, created: false };

  await beforeCreate?.();
  const audio = await synthesize(clean, voice, deliveryFor(speaker));
  await store.save({ hash, voice, characters, audio });
  return { hash, voice, characters, created: true };
}
