import { CheckSquare, GraduationCap, MessageCircle, Mic, Users } from "lucide-react";
import { DailyActiveCard } from "@/components/admin/DailyActiveCard";
import { DateRangePicker, type Preset } from "@/components/admin/DateRangePicker";
import { FunnelCard } from "@/components/admin/FunnelCard";
import { Hero } from "@/components/admin/Hero";
import { KpiCard } from "@/components/admin/KpiCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { SpendCard } from "@/components/admin/SpendCard";
import { StopList } from "@/components/admin/StopList";
import type { OverviewData } from "@/lib/admin/data";
import { formatNumber } from "@/lib/admin/format";
import { funnelSentence } from "@/lib/admin/funnel";
import { formatShortDay, type DateRange } from "@/lib/admin/range";
import { changePercent, seriesStats } from "@/lib/admin/series";

const WHEN: Record<DateRange["key"], string> = {
  today: "today",
  "7d": "in the last 7 days",
  "14d": "in the last 14 days",
  "30d": "in the last 30 days",
  month: "this month",
  all: "since the start",
  custom: "in this period",
};

/** The Overview page, from data. It has no data access of its own, so the same view can be previewed with sample data. */
export function OverviewView({
  data,
  range,
  today,
  earliest,
  presets,
  basePath = "/admin",
  lessonsHref = "/admin/lessons",
}: {
  data: OverviewData;
  range: DateRange;
  today: string;
  earliest: string;
  presets: Preset[];
  basePath?: string;
  lessonsHref?: string;
}) {
  const { totals, previous, daily } = data;
  const series = (pick: (row: OverviewData["daily"][number]) => number) => daily.map((row) => ({ day: row.day, value: pick(row) }));

  const kpis = [
    {
      key: "new",
      icon: Users,
      iconClassName: "bg-[var(--a-icon-teal)] text-[var(--a-teal-ink)]",
      label: "New learners",
      value: totals.newLearners,
      before: previous?.newLearners ?? null,
      caption: `${formatNumber(totals.learners)} learners in total`,
      points: series((row) => row.newLearners),
    },
    {
      key: "lessons",
      icon: GraduationCap,
      iconClassName: "bg-[var(--a-icon-peach)] text-[var(--a-warn-ink)]",
      label: "Lessons completed",
      value: totals.lessonsCompleted,
      before: previous?.lessonsCompleted ?? null,
      caption: "finished lessons",
      points: series((row) => row.lessonsCompleted),
    },
    {
      key: "quiz",
      icon: CheckSquare,
      iconClassName: "bg-[var(--a-icon-pink)] text-[var(--a-bad-ink)]",
      label: "Quiz answers",
      value: totals.quizAnswers,
      before: previous?.quizAnswers ?? null,
      caption: "answers given",
      points: series((row) => row.quizAnswers),
    },
    {
      key: "chat",
      icon: MessageCircle,
      iconClassName: "bg-[var(--a-icon-green)] text-[var(--a-good-ink)]",
      label: "Chat messages",
      value: totals.chatMessages,
      before: previous?.chatMessages ?? null,
      caption: "messages to the tutor",
      points: series((row) => row.chatMessages),
    },
    {
      key: "speaking",
      icon: Mic,
      iconClassName: "bg-[var(--a-icon-yellow)] text-[var(--a-warn-ink)]",
      label: "Speaking attempts",
      value: totals.speakingAttempts,
      before: previous?.speakingAttempts ?? null,
      caption: "recordings checked",
      points: series((row) => row.speakingAttempts),
    },
  ];

  const heroSubtitle =
    data.firstLesson && data.stuck[0]
      ? data.firstLesson.number === data.stuck[0].number
        ? `Most learners start with Lesson ${data.firstLesson.number}, and it is also where the most people stop.`
        : `Most learners start with Lesson ${data.firstLesson.number}; the course loses the most people at Lesson ${data.stuck[0].number}.`
      : data.stuck[0]
        ? `The course loses the most people at Lesson ${data.stuck[0].number}.`
        : "Nobody is stuck partway through a lesson.";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        subtitle={`${range.caption}${range.previous === null && range.key !== "all" ? ` · Lang Buddy opened on ${formatShortDay(earliest)}, so there is nothing earlier to compare` : ""}`}
      >
        <DateRangePicker
          // A new range is a new picker, so the panel closes after a choice.
          key={`${range.key}-${range.from}-${range.to}`}
          label={range.label}
          caption={range.caption}
          currentKey={range.key}
          from={range.from}
          to={range.to}
          presets={presets}
          basePath={basePath}
          minDay={earliest}
          maxDay={today}
        />
      </PageHeader>

      <Hero
        eyebrow={range.label}
        title={`${totals.activeLearners} of ${totals.learners} learners were active ${WHEN[range.key]}.`}
        subtitle={heroSubtitle}
        percent={totals.learners > 0 ? Math.round((totals.activeLearners / totals.learners) * 100) : 0}
        ringLabel="of learners active"
        tiles={[
          {
            value: formatNumber(totals.lessonsCompleted),
            label: "lessons finished",
            note: previous ? undefined : "no earlier data",
          },
        ]}
      />

      <section aria-label="Key numbers" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((kpi) => (
          <KpiCard
            key={kpi.key}
            icon={kpi.icon}
            iconClassName={kpi.iconClassName}
            label={kpi.label}
            value={formatNumber(kpi.value)}
            caption={kpi.caption}
            change={changePercent(kpi.value, kpi.before)}
            points={kpi.points}
            stats={seriesStats(kpi.points, today)}
          />
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <DailyActiveCard points={series((row) => row.activeLearners)} today={today} caption={range.caption} />
        <FunnelCard stages={data.funnel} sentence={funnelSentence(data.funnel)} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <SpendCard spend={data.spend} today={today} />
        <StopList rows={data.stuck} href={lessonsHref} />
      </div>
    </div>
  );
}
