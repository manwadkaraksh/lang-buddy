"use client";

import { QuizTopicCard } from "@/components/QuizTopicCard";
import { PRACTISE_TOPICS, type PractiseTopic, type TopicAvailability } from "@/lib/quiz/targets";

const TOPIC_DESCRIPTIONS: Record<PractiseTopic, string> = {
  Articles: "Pick der, die or das for your saved nouns.",
  Plurals: "Type the plural of your saved nouns.",
  Pronouns: "Fill in ich, mir, ihn and the others from your notes' examples.",
  Cases: "Fill in the right article or ending from your notes' examples.",
  Prepositions: "Fill in mit, seit, gegen and friends from your notes' examples.",
  Verbs: "Fill in verb forms from your notes, including conjugation tables.",
  "Modal verbs": "Fill in können, müssen, möchten and the others from your notes.",
  "Separable verbs": "Fill in verbs that split or never split, from your notes.",
  Perfekt: "Fill in participles and helpers from your notes' examples.",
  "Word order": "Fill in words from your notes' example sentences.",
  Questions: "Fill in question words and question forms from your notes.",
  Adjectives: "Fill in describing words from your notes' examples.",
  "Numbers & time": "Fill in numbers, times and dates from your notes' examples.",
  "Greetings & wishes": "Fill in greetings, goodbyes and wishes from your notes.",
  Phrases: "Fill in everyday phrases from your notes' examples.",
};

// Two groups so fifteen cards stay easy to scan.
const GROUPS: { id: string; label: string; topics: readonly PractiseTopic[] }[] = [
  { id: "grammar", label: "Grammar", topics: PRACTISE_TOPICS.slice(0, 12) },
  { id: "everyday", label: "Everyday language", topics: PRACTISE_TOPICS.slice(12) },
];

const FROM_WORDS: readonly PractiseTopic[] = ["Articles", "Plurals"];

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/** Every topic the learner can practise, as a grid of cards. */
export function PracticeTopics({
  availability,
  onPractise,
}: {
  availability: Record<PractiseTopic, TopicAvailability>;
  onPractise: (topic: PractiseTopic) => void;
}) {
  return (
    <section aria-labelledby="practise-topic" className="rounded-lg border border-line bg-surface p-5 md:p-6">
      <h2 id="practise-topic" className={LABEL}>
        Practise a topic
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
                source={FROM_WORDS.includes(topic) ? "From your words" : "From notes"}
                availability={availability[topic]}
                // An odd last card fills the row instead of leaving a hole.
                className="sm:last:odd:col-span-2"
                onPractise={() => onPractise(topic)}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
