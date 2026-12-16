import { z } from "zod";
import { Line } from "./schema";

// Companion to schema.ts: the shapes of cast.json and course.json (lessons live in schema.ts).
const Id = z.string().regex(/^[a-z0-9][a-z0-9.-]*$/);

// The A1 cast, then the eight who join in A2. One list for every level: a level's cast.json says who is in it.
export const CastCharId = z.enum(["maya", "jonas", "schulz", "ozturk", "lena", "sophie", "priya", "brandt", "carlos", "aylin", "amma", "stefan", "ute", "kowalski"]);

export const Character = z.object({
  id: CastCharId,
  name: z.string(),
  role: z.string(), // short label under the avatar: "Her flatmate"
  bio: z.string(), // who they are
  howTheyTalk: z.string(),
  sample: Line, // sample line in German and English
  introducedIn: Id, // the lesson whose "Meet the cast" step introduces them, e.g. "a1-01"
});

export const Cast = z.object({
  // The learner's stand-in in this level's story (Maya in A1, Priya in A2): their bubbles sit on the right, and they mark the next lesson on the course map.
  lead: CastCharId,
  characters: z.array(Character).min(1),
});

export const CourseModule = z.object({
  id: Id, // "a1-m1"
  title: z.string(),
  shortTitle: z.string(), // one or two words for the module dropdown: "Greetings"
  subtitle: z.string(),
  description: z.string(),
  task: z.string(), // the module's real-world task
  lessonIds: z.array(Id),
});

export const Course = z.object({
  id: Id, // "a1"
  level: z.string(), // "A1"
  levelName: z.string(), // "Beginner": shown with the level in the pill and the level menu
  // A course that is not published is hidden from learners in production (no menu row, no lesson pages); in development
  // it shows so its lessons can be checked. A new level stays unpublished until its first module is converted.
  published: z.boolean().default(true),
  title: z.string(),
  modules: z.array(CourseModule).min(1),
});

export type Character = z.infer<typeof Character>;
export type Cast = z.infer<typeof Cast>;
export type CourseModule = z.infer<typeof CourseModule>;
export type Course = z.infer<typeof Course>;
