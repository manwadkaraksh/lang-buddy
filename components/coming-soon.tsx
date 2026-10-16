export function ComingSoon({
  title,
  subtitle,
  milestone,
}: {
  title: string;
  subtitle?: string;
  milestone: number;
}) {
  return (
    <section className="max-w-2xl space-y-2">
      <h1 className="font-german text-4xl font-semibold">{title}</h1>
      {subtitle && <p className="text-ink-2">{subtitle}</p>}
      <p className="text-ink-2">Coming in Milestone {milestone}.</p>
    </section>
  );
}
