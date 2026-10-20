"use client";

import { Button } from "@/components/ui/button";
import { PRACTISE_TOPICS, isPractiseTopic, type PractiseTopic, type TopicAvailability } from "@/lib/quiz/targets";

const TOPIC_DESCRIPTIONS: Record<PractiseTopic, string> = {
  Articles: "Pick der, die or das for your saved nouns.",
  Plurals: "Type the plural of your saved nouns.",
  Verbs: "Fill in verb forms from your notes, including conjugation tables.",
  Cases: "Fill in the right article or ending from your notes' examples.",
  "Word order": "Fill in words from your notes' example sentences.",
};

export type WeakTopicRow = { topic: string; insight: string };

const CARD = "rounded-lg border border-line bg-surface p-5 md:p-6";
// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/**
 * The topic practice on the Practice tab: "Focus next" (the learner's weak topics, each with a kind sentence) and
 * a list of every topic they can practise. A topic that cannot be practised yet says why, in words.
 */
export function PracticeTopics({
  weakTopics,
  availability,
  onPractise,
}: {
  weakTopics: WeakTopicRow[];
  availability: Record<PractiseTopic, TopicAvailability>;
  onPractise: (topic: PractiseTopic) => void;
}) {
  return (
    <>
      {weakTopics.length > 0 && (
        <section aria-labelledby="focus-next" className={CARD}>
          <h2 id="focus-next" className={LABEL}>
            Focus next
          </h2>
          <ul className="mt-3 divide-y divide-line">
            {weakTopics.map(({ topic, insight }) => {
              const canPractise = isPractiseTopic(topic) && availability[topic].available;
              return (
                <li key={topic} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1 basis-60">
                    <p className="font-semibold">{topic}</p>
                    <p className="text-ink-2">{canPractise ? insight : `${insight} There is no practice for this one yet.`}</p>
                  </div>
                  {canPractise && (
                    <Button type="button" variant="outline" size="sm" onClick={() => onPractise(topic as PractiseTopic)}>
                      Practise<span className="sr-only"> {topic}</span>
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="practise-topic" className={CARD}>
        <h2 id="practise-topic" className={LABEL}>
          Practise a topic
        </h2>
        <ul className="mt-3 divide-y divide-line">
          {PRACTISE_TOPICS.map((topic) => {
            const { available, reason } = availability[topic];
            const describedBy = `topic-${topic.replace(/\s/g, "-")}`;
            return (
              <li key={topic} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-semibold">{topic}</p>
                  <p id={describedBy} className="text-ink-2">
                    {available ? TOPIC_DESCRIPTIONS[topic] : reason}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!available}
                  aria-describedby={describedBy}
                  onClick={() => onPractise(topic)}
                >
                  Practise<span className="sr-only"> {topic}</span>
                </Button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
