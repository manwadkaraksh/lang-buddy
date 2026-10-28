import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StatCard } from "@/components/admin/StatCard";
import { StatusPill } from "@/components/admin/StatusPill";
import { FOCUS, LINK, TD, TH } from "@/components/admin/styles";
import { loadLearner, totalLessons } from "@/lib/admin/data";
import { formatAgo, formatDate, formatNumber } from "@/lib/admin/format";
import { activityState } from "@/lib/admin/learners";
import { lessonsPercent } from "@/lib/admin/lists";
import { requireAdmin } from "@/lib/admin/require-admin";
import { cn } from "@/lib/utils";

const STATE = { new: "Not started", active: "Active", quiet: "Quiet 7+ days" } as const;

export default async function AdminLearnerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  // Anything that is not an account id is simply not found, before the database is asked.
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const found = await loadLearner(id);
  if (!found) notFound();

  const { learner, lessons } = found;
  const now = new Date();
  const state = activityState(learner, now);
  const touched = lessons.filter((lesson) => lesson.status !== "not started");
  const percent = lessonsPercent(learner.lessonsCompleted, totalLessons());

  return (
    <div className="space-y-6">
      <Link href="/admin/learners" className={cn(LINK, "inline-flex min-h-11 items-center gap-2 rounded-md no-underline", FOCUS)}>
        <ArrowLeft size={16} aria-hidden /> All learners
      </Link>

      <div className="space-y-2">
        <h1 className="text-title-lg">{learner.name || "No name yet"}</h1>
        <p className="break-all text-[var(--a-ink-2)]">{learner.email || "No email"}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--a-ink-2)]">
          <StatusPill tone={state === "active" ? "good" : state === "quiet" ? "warn" : "none"} dot={state !== "new"}>
            {STATE[state]}
          </StatusPill>
          Joined {formatDate(learner.joinedAt)}, last active {formatAgo(learner.lastActive, now)}.{learner.level ? ` Level ${learner.level}.` : ""}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Lessons done" value={`${percent}%`} note={`${learner.lessonsCompleted} of ${totalLessons()} · ${learner.lessonsStarted} opened`} />
        <StatCard label="Words saved" value={formatNumber(learner.wordsSaved)} />
        <StatCard
          label="Quiz answers"
          value={formatNumber(learner.quizAnswers)}
          note={learner.quizAccuracy === null ? "None yet" : `${learner.quizAccuracy}% right`}
        />
        <StatCard
          label="Chat and speaking"
          value={`${formatNumber(learner.chatMessages)} / ${formatNumber(learner.speakingAttempts)}`}
          note="Messages sent / speaking attempts"
        />
      </div>

      <section aria-labelledby="lessons" className="space-y-3">
        <h2 id="lessons" className="text-label uppercase text-[var(--a-ink-2)]">
          Lessons
        </h2>
        {touched.length === 0 ? (
          <p className="rounded-[24px] border border-[var(--a-line)] bg-[var(--a-surface)] p-6 text-[var(--a-ink-2)]">This learner has not opened a lesson yet.</p>
        ) : (
          <div className="overflow-hidden rounded-[24px] border border-[var(--a-line)] bg-[var(--a-surface)] shadow-[var(--a-shadow)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <caption className="sr-only">Every lesson this learner has opened, with where they stopped</caption>
                <thead className="border-b border-[var(--a-line)]">
                  <tr>
                    <th scope="col" className={TH}>Lesson</th>
                    <th scope="col" className={TH}>Status</th>
                    <th scope="col" className={`${TH} text-right`}>Best score</th>
                    <th scope="col" className={TH}>Opened</th>
                    <th scope="col" className={TH}>Last worked on</th>
                    <th scope="col" className={TH}>Stopped at</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--a-line)]">
                  {touched.map((lesson) => (
                    <tr key={lesson.lessonId}>
                      <th scope="row" className={cn(TD, "text-left font-semibold")}>
                        {lesson.number}. {lesson.title}
                      </th>
                      <td className={TD}>
                        <StatusPill tone={lesson.status === "completed" ? "good" : "warn"} dot>
                          {lesson.status === "completed" ? "Finished" : "In progress"}
                        </StatusPill>
                      </td>
                      <td className={cn(TD, "text-right tabular-nums")}>{lesson.bestScore ?? "–"}</td>
                      <td className={TD}>{lesson.startedAt ? formatDate(lesson.startedAt) : "–"}</td>
                      <td className={TD}>{lesson.updatedAt ? formatAgo(lesson.updatedAt, now) : "–"}</td>
                      <td className={TD}>{lesson.stoppedAt ?? "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
