/** A page title with a short line under it, and room on the right for the date range or other controls. */
export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 space-y-1.5">
        <h1 className="text-title-lg">{title}</h1>
        {subtitle && <p className="max-w-2xl text-[var(--a-ink-2)]">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
