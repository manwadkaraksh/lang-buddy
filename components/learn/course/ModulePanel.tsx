import Link from "next/link";
import { Check, ClipboardCheck, Flag, Lock } from "lucide-react";
import { Avatar } from "@/components/learn/Avatar";
import { German } from "@/components/learn/German";
import { Button } from "@/components/ui/button";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import type { AvatarWho } from "@/components/learn/avatar/avatar-types";
import type { LessonView, ModuleView } from "@/lib/learn/course-view";
import { cn } from "@/lib/utils";
import { checkpointTitle, foldableLessons, lessonLabel, moduleCounts } from "./course-helpers";
import { isExamPracticeId } from "@/lib/content/lesson-id";

export const CHECKPOINT_ID = "checkpoint";

// The path winds right and back by these many px, one per row; every row has the same height so the dotted line can be drawn from the numbers.
const WINDING = [0, 24, 48, 24];
const ROW = 72;
const SLOT = 48; // px, the square the node sits in, so a smaller node keeps the same centre

type Row = { key: string; lesson: LessonView | null };

function Node({ lesson, isNext }: { lesson: LessonView | null; isNext: boolean }) {
  if (!lesson) return null;
  const size = isNext ? "size-12 text-lg" : "size-11 text-base";
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full border-2 font-bold",
        size,
        lesson.status === "completed" && "border-brand bg-brand-wash text-brand-ink",
        lesson.status === "locked" && "border-line bg-surface text-ink-2",
        (lesson.status === "available" || lesson.status === "started") && !isNext && "border-brand bg-surface text-brand-ink",
        isNext && "border-brand bg-brand text-brand-foreground ring-4 ring-brand/20",
      )}
    >
      {lesson.status === "completed" ? <Check size={18} /> : lesson.status === "locked" ? <Lock size={16} /> : lesson.number}
    </span>
  );
}

/** The chosen module: its numbers, its description and the winding path of its lessons ending in the checkpoint. */
export function ModulePanel({
  module,
  lead,
  nextLessonId,
  selectedId,
  onSelect,
  showDone,
  onToggleDone,
}: {
  module: ModuleView;
  lead: AvatarWho;
  nextLessonId: string | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  showDone: boolean;
  onToggleDone: () => void;
}) {
  const { mains, extras, mainsDone } = moduleCounts(module);
  const folded = foldableLessons(module);
  const visible = showDone ? module.lessons : module.lessons.slice(folded.length);
  const rows: Row[] = [...visible.map((lesson) => ({ key: lesson.id, lesson })), { key: CHECKPOINT_ID, lesson: null }];
  const offsetOf = (index: number) => WINDING[index % WINDING.length];
  const centre = (index: number) => ({ x: offsetOf(index) + SLOT / 2, y: index * ROW + ROW / 2 });
  const width = Math.max(...WINDING) + SLOT;
  const segments = rows.slice(1).map((_, i) => {
    const from = centre(i);
    const to = centre(i + 1);
    const mid = (from.y + to.y) / 2;
    return `M${from.x} ${from.y + SLOT / 2 - 2} C${from.x} ${mid} ${to.x} ${mid} ${to.x} ${to.y - SLOT / 2 + 2}`;
  });

  return (
    <section aria-labelledby="module-heading" className="min-w-0 rounded-lg border border-line bg-surface p-5 md:p-6">
      <p className={LABEL}>
        Module {module.number} · {mains} lessons{extras > 0 ? ` + ${extras} optional` : ""} + checkpoint
      </p>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="module-heading" className="text-title">
          {module.title}
        </h2>
        <p className="text-sm font-bold text-brand-ink">
          {mainsDone} of {mains} done
        </p>
      </div>
      <p className="mt-2 max-w-prose text-ink-2">{module.description}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
      {folded.length > 0 && (
        <button
          type="button"
          aria-expanded={showDone}
          onClick={onToggleDone}
          className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-3 text-sm font-bold hover:bg-secondary/50", FOCUS_RING)}
        >
          <span aria-hidden className="grid size-6 place-items-center rounded-full bg-brand-wash text-brand-ink">
            <Check size={14} />
          </span>
          {folded.length} {folded.length === 1 ? "lesson" : "lessons"} done · {showDone ? "Hide" : "Show"}
        </button>
      )}
      {/* A short quiz from lessons already finished. Optional, and never gates the next lesson. */}
      {module.canReview && (
        <Button asChild variant="outline" size="sm" className="min-h-11">
          <Link href={`/learn/review/${module.id}`}>
            <ClipboardCheck aria-hidden /> Review this module
          </Link>
        </Button>
      )}
      </div>

      <ol className="relative mt-4">
        <svg aria-hidden width={width} height={rows.length * ROW} className="pointer-events-none absolute left-0 top-0 overflow-visible">
          {segments.map((d, i) => (
            <path key={i} d={d} fill="none" className="stroke-line" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />
          ))}
        </svg>
        {rows.map((row, index) => {
          const lesson = row.lesson;
          const isNext = lesson?.id === nextLessonId;
          const selected = (lesson?.id ?? CHECKPOINT_ID) === selectedId;
          const muted = !lesson || lesson.status === "locked";
          return (
            <li key={row.key} style={{ height: ROW }}>
              <button
                type="button"
                onClick={() => onSelect(lesson?.id ?? CHECKPOINT_ID)}
                aria-label={lesson ? lessonLabel(lesson) : `Checkpoint: ${checkpointTitle(module.task)}${module.isComplete ? ". Reached." : "."}`}
                aria-current={selected ? "true" : undefined}
                style={{ paddingLeft: offsetOf(index) }}
                className={cn("relative flex h-full w-full items-center gap-3 rounded-md text-left", selected && "bg-secondary/50", FOCUS_RING)}
              >
                <span className="grid shrink-0 place-items-center" style={{ width: SLOT, height: SLOT }}>
                  {lesson ? (
                    <Node lesson={lesson} isNext={isNext} />
                  ) : (
                    <span aria-hidden className={cn("grid size-11 place-items-center rounded-full border-2 border-dashed", module.isComplete ? "border-brand bg-brand-wash text-brand-ink" : "border-line bg-surface text-ink-2")}>
                      {module.isComplete ? <Check size={18} /> : <Flag size={16} />}
                    </span>
                  )}
                </span>
                <span aria-hidden className="min-w-0">
                  <span className={cn("block font-bold leading-snug", muted && "text-ink-2")}>
                    {lesson ? (
                      <>
                        {lesson.isExtra ? "" : `${lesson.number}. `}
                        <German>{lesson.title}</German>
                      </>
                    ) : (
                      <span className="line-clamp-2">Checkpoint: {checkpointTitle(module.task)}</span>
                    )}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-2">
                    {isNext && <span className="rounded-full bg-brand-wash px-2 py-0.5 font-bold text-brand-ink">Up next</span>}
                    {lesson ? (
                      <span>
                        {lesson.isExtra && (isExamPracticeId(lesson.id) ? "Exam practice · " : "Extra · ")}
                        {lesson.status === "started" && !isNext && "In progress · "}
                        {lesson.minutes} min
                        {lesson.status === "locked" && " · Locked"}
                        {lesson.status === "completed" && lesson.bestScore !== null && ` · ${lesson.bestScore}/${lesson.questionCount}`}
                      </span>
                    ) : (
                      <span>{module.isComplete ? "Checkpoint reached" : "Module task"}</span>
                    )}
                  </span>
                </span>
                {isNext && <Avatar who={lead} mood="happy" size={32} decorative className="hidden shrink-0 sm:block" />}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
