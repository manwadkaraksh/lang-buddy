import a1Cast from "@/content/a1/cast.json";
import a2Cast from "@/content/a2/cast.json";

// Names and leads of every level's cast, for writing shown outside a lesson (the exam texts in Notes).

const NAMES = new Map([...a1Cast.characters, ...a2Cast.characters].map((character) => [character.id, character.name]));

/** A speaker's printed name: a walk-on's own name, "Narrator", or the cast name. */
export function castName(who: string, name?: string): string {
  if (who === "extra") return name ?? "Someone";
  if (who === "narrator") return "Narrator";
  return NAMES.get(who) ?? who;
}

/** The story's lead for a lesson id ("a2-05" is Priya's story, every other lesson Maya's). */
export function leadOf(lessonId: string | null): string {
  return lessonId?.startsWith("a2-") ? a2Cast.lead : a1Cast.lead;
}
