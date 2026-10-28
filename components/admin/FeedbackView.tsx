import Link from "next/link";
import { Bug, Inbox, Lightbulb } from "lucide-react";
import { FeedbackStatusButtons } from "@/components/admin/FeedbackStatusButtons";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusPill } from "@/components/admin/StatusPill";
import { CHIP, CHIP_ACTIVE, CHIP_IDLE, FOCUS, LINK } from "@/components/admin/styles";
import type { FeedbackItem, FeedbackStatus } from "@/lib/admin/data";
import { formatAgo, formatDate } from "@/lib/admin/format";
import { feedbackSentence, splitFeedback } from "@/lib/admin/feedback-text";
import { cn } from "@/lib/utils";

const KIND = {
  bug: { label: "Bug", icon: Bug },
  idea: { label: "Idea", icon: Lightbulb },
  other: { label: "Other", icon: Inbox },
} as const;

const STATUS = { new: "New", seen: "Seen", done: "Done" } as const;
const STATUS_TONE = { new: "good", seen: "warn", done: "none" } as const;

const FILTERS: { value: FeedbackStatus | "all"; label: string }[] = [
  { value: "new", label: "New" },
  { value: "seen", label: "Seen" },
  { value: "done", label: "Done" },
  { value: "all", label: "All" },
];

/** The Feedback page, from data: a summary sentence, filters with counts, and one card per message with who sent it and from where. */
export function FeedbackView({
  items,
  counts,
  status,
  now,
  recent,
  basePath = "/admin/feedback",
  learnerPath = "/admin/learners",
}: {
  items: FeedbackItem[];
  counts: Record<FeedbackStatus | "all", number>;
  status: FeedbackStatus | "all";
  now: Date;
  /** The new messages from this week, for the summary sentence (the list may be filtered to another status). */
  recent: FeedbackItem[];
  basePath?: string;
  learnerPath?: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader title="Feedback" subtitle="What learners sent from “Send feedback”, newest first (up to 200)." />

      <p className="text-title">{feedbackSentence(recent, now)}</p>

      <nav aria-label="Filter feedback by status" className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={`${basePath}?status=${filter.value}`}
            aria-current={status === filter.value ? "true" : undefined}
            className={cn(CHIP, FOCUS, status === filter.value ? CHIP_ACTIVE : CHIP_IDLE)}
          >
            {filter.label}
            <span className="text-[var(--a-ink-2)]">{counts[filter.value]}</span>
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <p className="rounded-[24px] border border-[var(--a-line)] bg-[var(--a-surface)] p-6 text-[var(--a-ink-2)]">Nothing here.</p>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => {
            const { title, body } = splitFeedback(item.message);
            const Kind = KIND[item.kind];
            const environment = [item.browser, item.viewport, item.theme ? `${item.theme} theme` : ""].filter(Boolean).join(", ");
            return (
              <li key={item.id} className="overflow-hidden rounded-[24px] border border-[var(--a-line)] bg-[var(--a-surface)] shadow-[var(--a-shadow)]">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--a-line)] bg-[var(--a-subtle)] px-5 py-3">
                  <p className="flex items-center gap-2.5 text-sm font-semibold">
                    <span className="grid size-7 place-items-center rounded-lg bg-[var(--a-surface)] text-[var(--a-ink-2)]">
                      <Kind.icon size={14} aria-hidden />
                    </span>
                    <span className="text-[var(--a-ink-2)]">FB-{item.number}</span>
                    <span aria-hidden className="text-[var(--a-ink-2)]">·</span>
                    {Kind.label}
                  </p>
                  <StatusPill tone={STATUS_TONE[item.status]} className="uppercase tracking-wide">
                    {STATUS[item.status]}
                  </StatusPill>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_20rem]">
                  <div className="space-y-3 p-5">
                    <h2 className="text-[1.05rem] font-bold leading-snug">{title}</h2>
                    {body && <p className="whitespace-pre-wrap break-words text-[var(--a-ink)]">{body}</p>}
                    <FeedbackStatusButtons id={item.id} status={item.status} />
                  </div>
                  <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 border-t border-[var(--a-line)] p-5 text-sm lg:border-l lg:border-t-0">
                    <dt className="text-[var(--a-ink-2)]">Reporter</dt>
                    <dd className="break-all">
                      <Link href={`${learnerPath}/${item.learnerId}`} className={cn(LINK, "rounded-sm", FOCUS)}>
                        {item.email || "A learner"}
                      </Link>
                    </dd>
                    <dt className="text-[var(--a-ink-2)]">Created</dt>
                    <dd>
                      {formatDate(item.createdAt)} ({formatAgo(item.createdAt, now)})
                    </dd>
                    {item.page && (
                      <>
                        <dt className="text-[var(--a-ink-2)]">Page</dt>
                        <dd className="break-all font-mono text-[0.8rem]">{item.page}</dd>
                      </>
                    )}
                    {environment && (
                      <>
                        <dt className="text-[var(--a-ink-2)]">Environment</dt>
                        <dd>{environment}</dd>
                      </>
                    )}
                    {item.appVersion && (
                      <>
                        <dt className="text-[var(--a-ink-2)]">Version</dt>
                        <dd>{item.appVersion}</dd>
                      </>
                    )}
                  </dl>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
