import { PageContainer } from "@/components/PageContainer";

export function ComingSoon({
  title,
  subtitle,
  milestone,
}: {
  title: string;
  subtitle?: React.ReactNode;
  milestone: number;
}) {
  return (
    <PageContainer>
      <section className="space-y-2">
        <h1 className="font-german text-title-lg">{title}</h1>
        {subtitle && <p className="text-ink-2">{subtitle}</p>}
        <p className="text-ink-2">Coming in Milestone {milestone}.</p>
      </section>
    </PageContainer>
  );
}
