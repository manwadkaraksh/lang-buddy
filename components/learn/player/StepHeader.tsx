import type { RefObject } from "react";
import { LABEL } from "@/components/learn/styles";

/** The heading every step starts with. It takes focus when the step opens, so screen readers start here. */
export function StepHeader({
  eyebrow,
  title,
  headingRef,
  children,
}: {
  eyebrow: string;
  title: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  children?: React.ReactNode;
}) {
  return (
    <header className="space-y-2">
      <p className={LABEL}>{eyebrow}</p>
      <h1 ref={headingRef} tabIndex={-1} className="text-title-lg outline-none">
        {title}
      </h1>
      {children}
    </header>
  );
}
