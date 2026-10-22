import { cn } from "@/lib/utils";

/** German text in a lesson: sets lang="de" so screen readers switch voice. */
export function German({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span lang="de" className={cn("font-german", className)}>
      {children}
    </span>
  );
}
