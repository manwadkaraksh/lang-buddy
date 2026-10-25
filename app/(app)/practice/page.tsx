import { QuizView, type LinkedTarget } from "@/components/QuizView";
import { logger } from "@/lib/logger";
import { getAllNotes } from "@/lib/notes/notes";
import { weakTopicInsight } from "@/lib/progress/insight";
import { loadWeakTopics } from "@/lib/progress/load-weak-topics";
import { isNoteQuizzable } from "@/lib/quiz/note-questions";
import { countDueWords } from "@/lib/quiz/select-words";
import { isPracticeTopic, topicAvailability } from "@/lib/quiz/targets";
import { createClient } from "@/lib/supabase/server";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { getSavedWords } from "@/lib/words/saved-words";

export const metadata = { title: "Practice" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const [words, notes, weak, progress] = await Promise.all([
    getSavedWords(supabase),
    getAllNotes(supabase),
    // Without the ranking the page just has no Focus next card.
    loadWeakTopics(supabase).catch((error) => {
      logger.error("weak topics failed", { type: String(error) });
      return [];
    }),
    getLessonProgress(supabase),
  ]);

  // A topic or note named in the link is offered first, never started on its own.
  let linked: LinkedTarget | null = null;
  if (isPracticeTopic(params.topic)) {
    linked = { target: { kind: "topic", topic: params.topic }, title: params.topic };
  } else if (params.note) {
    const note = notes.find((candidate) => candidate.id === params.note);
    if (note && isNoteQuizzable(note)) linked = { target: { kind: "note", noteId: note.id }, title: note.title };
  }

  return (
    <QuizView
      wordCount={words.length}
      dueCount={countDueWords(words)}
      linked={linked}
      sayLessonCount={progress.filter((row) => row.status === "completed").length}
      weakTopics={weak.map((entry) => ({ topic: entry.topic, insight: weakTopicInsight(entry) }))}
      availability={topicAvailability(words, notes)}
    />
  );
}
