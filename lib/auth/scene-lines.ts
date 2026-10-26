import type { AvatarWho } from "@/components/learn/avatar/avatar-types";

// Welcome lines for the sign-in screen, one at random on each visit (PRD 8.1). They are written for this screen, not taken from the
// lessons: a learner arriving should be greeted, not hear a goodbye. Each cast member keeps their own way of speaking.
export type SceneLine = { who: AvatarWho; speaker: string; role: string; german: string; english: string };

export const SCENE_LINES: SceneLine[] = [
  { who: "maya", speaker: "Maya", role: "Learning German with you", german: "Schön, dass du da bist!", english: "So nice to have you here!" },
  { who: "jonas", speaker: "Jonas", role: "Maya's flatmate", german: "Komm rein, mach's dir gemütlich.", english: "Come on in and make yourself at home." },
  {
    who: "schulz",
    speaker: "Frau Schulz",
    role: "The neighbour downstairs",
    german: "Herzlich willkommen! Schön, dass Sie da sind.",
    english: "A warm welcome! Lovely to have you here.",
  },
  { who: "ozturk", speaker: "Herr Öztürk", role: "Runs the Späti on the corner", german: "Hallo! Schön, dich zu sehen.", english: "Hello! Good to see you." },
  { who: "lena", speaker: "Lena", role: "Maya's colleague", german: "Keine Sorge, wir lernen das zusammen.", english: "Don't worry, we'll learn this together." },
];

export function pickSceneLine(random = Math.random): SceneLine {
  return SCENE_LINES[Math.floor(random() * SCENE_LINES.length)];
}
