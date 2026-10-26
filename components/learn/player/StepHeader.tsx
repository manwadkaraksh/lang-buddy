import type { RefObject } from "react";
import { Clock, Info } from "lucide-react";
import { LABEL } from "@/components/learn/styles";

/**
 * The heading every step starts with. It takes focus when the step opens, so screen readers start here. An optional hint ends the
 * header as one quiet line ("Tap a card to flip it"), which is where a learner reads it before acting; it used to sit in the footer.
 */
export function StepHeader({
  eyebrow,
  title,
  headingRef,
  hint,
  hintIcon = "info",
  children,
}: {
  eyebrow: string;
  title: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  hint?: string;
  hintIcon?: "info" | "clock";
  children?: React.ReactNode;
}) {
  const Icon = hintIcon === "clock" ? Clock : Info;
  return (
    <header className="space-y-2">
      <p className={LABEL}>{eyebrow}</p>
      <h1 ref={headingRef} tabIndex={-1} className="text-title-lg outline-none">
        {title}
      </h1>
      {children}
      {hint && (
        <p className="flex items-center gap-2 text-sm text-ink-2">
          <Icon aria-hidden className="size-4 shrink-0" />
          {hint}
        </p>
      )}
    </header>
  );
}
