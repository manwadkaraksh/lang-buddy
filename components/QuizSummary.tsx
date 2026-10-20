import { ArticlePill } from "@/components/ArticlePill";
import { Button } from "@/components/ui/button";
import type { QuizResult } from "@/components/QuizSession";
import { BLANK_MARK, type QuizQuestion } from "@/lib/quiz/types";

/** One kind sentence about the round, then the number (insight first, number second). */
function insightFor(correct: number, total: number, hasWords: boolean): string {
  if (!hasWords) {
    // Note questions have no review card, so nothing "comes back"; point to the note instead.
    if (correct === total) return "Every answer right. Nice work on this one.";
    if (correct / total >= 0.7) return "Good work. Another round would make it stick.";
    return "A tricky round, and that is what practice is for. The note it comes from is worth a second look.";
  }
  if (correct === total) return "Every answer right. Those words will come back a little later.";
  if (correct / total >= 0.7) return "Good work. The words you missed will come back sooner.";
  return "A tricky round, and that is what practice is for. The words you missed will come back soon.";
}

/** The end of a quiz: how it went and the words to look at again. */
export function QuizSummary({
  results,
  unsavedCount,
  onAgain,
  onBack,
}: {
  results: QuizResult[];
  unsavedCount: number;
  onAgain: () => void;
  onBack: () => void;
}) {
  const correct = results.filter((result) => result.correct).length;
  // A word or sentence asked twice is listed once.
  const keyOf = (question: QuizQuestion) =>
    question.kind === "note_blank" ? `${question.noteId}:${question.sentence}` : question.wordId;
  const missed = [...new Map(results.filter((r) => !r.correct).map((r) => [keyOf(r.question), r.question])).values()];

  return (
    <section aria-label="Quiz results" className="space-y-6">
      <div className="space-y-3 rounded-lg border border-line bg-surface p-5 md:p-6">
        <p className="text-label uppercase text-ink-2">Quiz done</p>
        <h2 className="text-title">{insightFor(correct, results.length, results.some((r) => r.question.kind !== "note_blank"))}</h2>
        <p className="text-ink-2">
          You got <strong className="font-bold text-ink">{correct}</strong> of {results.length} right.
        </p>
        {unsavedCount > 0 && (
          <p className="text-sm text-ink-2">
            {unsavedCount === 1 ? "One answer" : `${unsavedCount} answers`} could not be saved, so{" "}
            {unsavedCount === 1 ? "it" : "they"} will not change when those words come back.
          </p>
        )}
      </div>

      {missed.length > 0 && (
        <div className="rounded-lg border border-line bg-surface p-5 md:p-6">
          <h3 className="text-label uppercase text-ink-2">To look at again</h3>
          <ul className="mt-3 divide-y divide-line">
            {missed.map((question) => (
              <li key={keyOf(question)} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0">
                {question.kind === "note_blank" ? (
                  <>
                    <span lang="de" className="text-german font-semibold">
                      {question.sentence.replace(BLANK_MARK, question.answer)}
                    </span>
                    <span className="text-ink-2">From the note: {question.noteTitle}</span>
                  </>
                ) : (
                  <>
                    <span className="flex items-baseline gap-2 text-german font-semibold">
                      {question.article && <ArticlePill article={question.article} />}
                      <span lang="de">{question.lemma}</span>
                    </span>
                    <span className="text-ink-2">{question.english}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={onAgain}>
          Quiz me again
        </Button>
        <Button type="button" variant="outline" onClick={onBack}>
          Back to Practice
        </Button>
      </div>
    </section>
  );
}
