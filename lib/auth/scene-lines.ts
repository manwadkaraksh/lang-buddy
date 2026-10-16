// Lines taken from Module 1, Lesson 1 ("Maya's first morning").
// The sign-in screen shows one at random on each visit.
export type SceneLine = { speaker: string; german: string; english: string };

export const SCENE_LINES: SceneLine[] = [
  { speaker: "Jonas", german: "Moin! Gut geschlafen?", english: "Morning! Sleep well?" },
  { speaker: "Frau Schulz", german: "Guten Morgen!", english: "Good morning!" },
  { speaker: "Lena", german: "Servus, Maya!", english: "Hi, Maya!" },
  { speaker: "Lena", german: "Tschüss, bis morgen!", english: "Bye, see you tomorrow!" },
  { speaker: "Maya", german: "Tschüss! Schönen Abend noch!", english: "Bye! Have a nice evening!" },
];

export function pickSceneLine(random = Math.random): SceneLine {
  return SCENE_LINES[Math.floor(random() * SCENE_LINES.length)];
}
