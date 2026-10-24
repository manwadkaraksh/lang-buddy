"use client";

import { QuizTopicCard } from "@/components/QuizTopicCard";
import { PRACTISE_TOPICS, type PractiseTopic, type TopicAvailability } from "@/lib/quiz/targets";

const TOPIC_DESCRIPTIONS: Record<PractiseTopic, string> = {
  Articles: "Pick der, die or das for your saved nouns.",
  Plurals: "Type the plural of your saved nouns.",
  Verbs: "Fill in verb forms from your notes, including conjugation tables.",
  Cases: "Fill in the right article or ending from your notes' examples.",
  "Word order": "Fill in words from your notes' example sentences.",
  Phrases: "Fill in everyday phrases from your notes' examples.",
  "Numbers & time": "Fill in numbers, times and dates from your notes' examples.",
};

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
      <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {PRACTISE_TOPICS.map((topic) => (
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
    </section>
  );
}
