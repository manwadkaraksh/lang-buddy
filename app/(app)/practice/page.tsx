import { QuizView, type LinkedTarget } from "@/components/QuizView";
import { logger } from "@/lib/logger";
import { getAllNotes } from "@/lib/notes/notes";
import { noteUnlock, unlockedNotes } from "@/lib/notes/unlock";
import { requireProfile } from "@/lib/profile/queries";
import { weakTopicInsight } from "@/lib/progress/insight";
import { loadWeakTopics } from "@/lib/progress/load-weak-topics";
import { isNoteQuizzable } from "@/lib/quiz/note-questions";
import { isPracticeTopic, topicAvailability } from "@/lib/quiz/targets";
import { createClient } from "@/lib/supabase/server";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { getWordCounts } from "@/lib/words/word-counts";
import { topicName } from "@/lib/notes/config";
import { getA1Rows } from "@/lib/vocabulary/list";
import { countKnownA1 } from "@/lib/vocabulary/progress";

export const metadata = { title: "Practice" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const [counts, allNotes, weak, progress, a1Known, a2Known] = await Promise.all([
    getWordCounts(supabase),
    getAllNotes(supabase),
    // Without the ranking the page just has no Focus next card.
    loadWeakTopics(supabase).catch((error) => {
      logger.error("weak topics failed", { type: String(error) });
      return [];
    }),
    getLessonProgress(supabase),
    countKnownA1(supabase, "a1"),
    countKnownA1(supabase, "a2"),
  ]);

  // Quizzes only draw on notes for lessons the learner has finished.
  const notes = unlockedNotes(allNotes, noteUnlock(progress, (await requireProfile()).profile?.level));

  // A topic or note named in the link is offered first, never started on its own.
  let linked: LinkedTarget | null = null;
  if (isPracticeTopic(params.topic)) {
    linked = { target: { kind: "topic", topic: params.topic }, title: topicName(params.topic) };
  } else if (params.note) {
    const note = notes.find((candidate) => candidate.id === params.note);
    if (note && isNoteQuizzable(note)) linked = { target: { kind: "note", noteId: note.id }, title: note.title };
  }

  return (
    <QuizView
      wordCount={counts.total}
      dueCount={counts.due}
      linked={linked}
      sayLessonCount={progress.filter((row) => row.status === "completed").length}
      a1WordCount={getA1Rows("a1").length}
      a2WordCount={getA1Rows("a2").length}
      a2KnownCount={a2Known}
      a1KnownCount={a1Known}
      weakTopics={weak.map((entry) => ({ topic: entry.topic, insight: weakTopicInsight(entry) }))}
      availability={topicAvailability(counts, notes)}
    />
  );
}
