"use client";

import { QuizTopicCard } from "@/components/QuizTopicCard";
import { PRACTICE_TOPICS, type PracticeTopic, type TopicAvailability } from "@/lib/quiz/targets";

const TOPIC_DESCRIPTIONS: Record<PracticeTopic, string> = {
  Articles: "Pick der, die or das for your saved nouns.",
  Plurals: "Type the plural of your saved nouns.",
  Pronouns: "Questions on ich, mir, ihn and the others, built on your notes.",
  Cases: "Questions on the right article or ending, built on your notes.",
  Prepositions: "Questions on mit, seit, gegen and friends, built on your notes.",
  Verbs: "Questions on verb forms, built on your notes and conjugation tables.",
  "Modal verbs": "Questions on können, müssen, möchten and the others, built on your notes.",
  "Separable verbs": "Questions on verbs that split or never split, built on your notes.",
  Perfekt: "Questions on participles and helpers, built on your notes.",
  "Word order": "Questions on where the words go, built on your notes.",
  Questions: "Questions on question words and question forms, built on your notes.",
  Adjectives: "Questions on describing words, built on your notes.",
  "Numbers & time": "Questions on numbers, times and dates, built on your notes.",
  "Greetings & wishes": "What to say when: hello, goodbyes, introductions, du or Sie, small talk and wishes.",
  Phrases: "What to say in everyday situations, built on your notes.",
};

// Two groups so fifteen cards stay easy to scan.
const GROUPS: { id: string; label: string; topics: readonly PracticeTopic[] }[] = [
  { id: "grammar", label: "Grammar", topics: PRACTICE_TOPICS.slice(0, 12) },
  { id: "everyday", label: "Everyday language", topics: PRACTICE_TOPICS.slice(12) },
];

const FROM_WORDS: readonly PracticeTopic[] = ["Articles", "Plurals"];

/** Where a card's questions come from: the learner's words, or how many of their unlocked notes. */
function sourceLabel(topic: PracticeTopic, availability: TopicAvailability): string {
  if (FROM_WORDS.includes(topic)) return "From your words";
  const count = availability.noteTitles?.length;
  return count ? `From ${count} ${count === 1 ? "note" : "notes"}` : "From notes";
}

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/** Every topic the learner can practice, as a grid of cards. */
export function PracticeTopics({
  availability,
  onPractice,
}: {
  availability: Record<PracticeTopic, TopicAvailability>;
  onPractice: (topic: PracticeTopic) => void;
}) {
  return (
    <section aria-labelledby="practice-topic" className="rounded-lg border border-line bg-surface p-5 md:p-6">
      <h2 id="practice-topic" className={LABEL}>
        Practice a topic
      </h2>
      {GROUPS.map((group) => (
        <div key={group.id} className="mt-4 first:mt-3">
          <h3 className="text-sm font-semibold text-ink-2">{group.label}</h3>
          <ul className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {group.topics.map((topic) => (
              <QuizTopicCard
                key={topic}
                topic={topic}
                description={TOPIC_DESCRIPTIONS[topic]}
                source={sourceLabel(topic, availability[topic])}
                availability={availability[topic]}
                // An odd last card fills the row instead of leaving a hole.
                className="sm:last:odd:col-span-2"
                onPractice={() => onPractice(topic)}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
