export function ComingSoon({ title, milestone }: { title: string; milestone: number }) {
  return (
    <section className="max-w-2xl space-y-2">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-muted-foreground">Coming in Milestone {milestone}.</p>
    </section>
  );
}
