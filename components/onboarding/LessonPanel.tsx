import { PreviewPanel } from "./PreviewPanel";
import { SpeechBubble } from "./SpeechBubble";

// The sounds Lesson 0 teaches first, worded as the lesson words them.
const SOUNDS = [
  { letters: "ei", hint: "like “eye”" },
  { letters: "ie", hint: "like “ee”" },
  { letters: "ü", hint: "say “ee”, round your lips" },
  { letters: "sch", hint: "like “sh”" },
  { letters: "z", hint: "like “ts”" },
] as const;

/** Step 3: a taste of Lesson 0. Text only: no audio here, so a new learner never spends listening allowance before they have chosen anything. */
export function LessonPanel() {
  return (
    <PreviewPanel label="A taste of Lesson 0">
      <SpeechBubble who="jonas" german="Entschuldigung!" english="ent-SHOOL-dee-goong · Excuse me!" />
      <div className="hidden space-y-3 lg:block">
        <p className="text-sm text-ink-2">Sounds that surprise English speakers:</p>
        <ul className="flex flex-wrap gap-2">
          {SOUNDS.map((sound) => (
            <li key={sound.letters} className="rounded-md bg-surface px-3 py-2">
              <span lang="de" className="block font-extrabold">
                {sound.letters}
              </span>
              <span className="block text-xs text-ink-2">{sound.hint}</span>
            </li>
          ))}
        </ul>
      </div>
    </PreviewPanel>
  );
}
