import { z } from "zod";
import { Line } from "./schema";

// Companion to schema.ts: the shapes of cast.json and course.json (lessons live in schema.ts).
const Id = z.string().regex(/^[a-z0-9][a-z0-9.-]*$/);

export const CastCharId = z.enum(["maya", "jonas", "schulz", "ozturk", "lena", "sophie"]);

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
  title: z.string(),
  modules: z.array(CourseModule).min(1),
});

export type Character = z.infer<typeof Character>;
export type Cast = z.infer<typeof Cast>;
export type CourseModule = z.infer<typeof CourseModule>;
export type Course = z.infer<typeof Course>;
