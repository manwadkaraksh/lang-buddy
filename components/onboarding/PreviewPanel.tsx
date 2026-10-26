import { cn } from "@/lib/utils";

/** The soft green panel beside (on phones, above) the question: a small preview of what comes next. It has no buttons, so it never takes focus. */
export function PreviewPanel({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col justify-center gap-5 rounded-lg bg-brand-wash p-5 lg:gap-7 lg:p-12", className)}>
      <p className="text-label uppercase text-ink-2">{label}</p>
      {children}
    </div>
  );
}
