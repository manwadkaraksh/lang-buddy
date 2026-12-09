/**
 * The course levels, in order. A new level (B1 ...) is one more id here, one more folder in content/, and its course and cast
 * imported in lib/content/load.ts. Safe for the browser: no course content in here.
 */
export const LEVEL_IDS = ["a1", "a2"] as const;

export type LevelId = (typeof LEVEL_IDS)[number];

/** Every learner starts here, and an unknown or closed level falls back to it. */
export const DEFAULT_LEVEL: LevelId = "a1";

export const isLevelId = (value: unknown): value is LevelId => typeof value === "string" && (LEVEL_IDS as readonly string[]).includes(value);

/** The level a lesson, module or other course id belongs to, from its prefix: "a2-05" and "a2-m1" give "a2". */
export function levelOf(id: string): LevelId | null {
  const prefix = id.split("-")[0]?.toLowerCase();
  return isLevelId(prefix) ? prefix : null;
}

/** The level saved on a profile ("A2") as a level id ("a2"), or null when it is not a known level. */
export function levelFromProfile(saved: string | null | undefined): LevelId | null {
  const id = saved?.trim().toLowerCase();
  return isLevelId(id) ? id : null;
}

/** How a level id is saved on the profile and shown to the learner: "A2". */
export const levelCode = (level: LevelId) => level.toUpperCase();
