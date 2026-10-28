/** One number with a label and, when it helps, a short note under it. */
export function StatCard({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-[24px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
      <p className="text-label uppercase text-[var(--a-ink-2)]">{label}</p>
      <p className="mt-1 text-[2rem] font-extrabold leading-tight tracking-tight">{value}</p>
      {note && <p className="mt-1 text-sm text-[var(--a-ink-2)]">{note}</p>}
    </div>
  );
}
