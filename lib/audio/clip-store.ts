import { createClient } from "@supabase/supabase-js";
import type { ClipStore } from "@/lib/audio/clips";
import { AUDIO_BUCKET, CLIP_URL_SECONDS } from "@/lib/audio/config";

// Clips live in a private Storage bucket, one file per hash, with a row in audio_clips saying it exists.
// Only the secret key can read or write either; learners get short-lived signed links.

export function createAudioAdmin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

type AudioAdmin = ReturnType<typeof createAudioAdmin>;

const pathOf = (hash: string) => `${hash}.mp3`;

export function supabaseClipStore(admin: AudioAdmin): ClipStore {
  return {
    async has(hash) {
      const { data, error } = await admin.from("audio_clips").select("hash").eq("hash", hash).maybeSingle();
      if (error) throw error;
      return data !== null;
    },
    async save({ hash, voice, characters, audio }) {
      const { error: uploadError } = await admin.storage
        .from(AUDIO_BUCKET)
        .upload(pathOf(hash), audio, { contentType: "audio/mpeg", upsert: true });
      if (uploadError) throw uploadError;
      const { error } = await admin.from("audio_clips").upsert({ hash, voice, characters }, { onConflict: "hash" });
      if (error) throw error;
    },
  };
}

export async function signedClipUrl(admin: AudioAdmin, hash: string): Promise<string> {
  const { data, error } = await admin.storage.from(AUDIO_BUCKET).createSignedUrl(pathOf(hash), CLIP_URL_SECONDS);
  if (error || !data) throw error ?? new Error("no signed url");
  return data.signedUrl;
}
