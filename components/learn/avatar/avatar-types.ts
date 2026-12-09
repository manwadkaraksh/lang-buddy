import type { z } from "zod";
import type { CastCharId } from "@/lib/content/course-schema";
import type { Mood as MoodSchema } from "@/lib/content/schema";

export type Mood = z.infer<typeof MoodSchema>;
export type AvatarWho = z.infer<typeof CastCharId>;

export const EXTRA_LOOK_COUNT = 4;
export const MOODS: Mood[] = ["neutral", "happy", "confused", "surprised"];
export const AVATAR_WHO: AvatarWho[] = ["maya", "jonas", "schulz", "ozturk", "lena", "sophie", "priya", "brandt", "carlos", "aylin", "amma", "stefan", "ute", "kowalski"];

/** True for a cast member (A1 or A2); the narrator has no avatar. */
export function isAvatarWho(who: string): who is AvatarWho {
  return (AVATAR_WHO as string[]).includes(who);
}
