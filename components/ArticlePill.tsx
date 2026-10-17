import { cn } from "@/lib/utils";

const STYLES = {
  der: "bg-der-wash text-der",
  die: "bg-die-wash text-die",
  das: "bg-das-wash text-das",
} as const;

/**
 * The only place article colour is used (PRD 9.1): a small pill with the article
 * printed inside it, so colour never carries meaning alone.
 */
export function ArticlePill({ article, className }: { article: "der" | "die" | "das"; className?: string }) {
  return (
    <span
      lang="de"
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 font-german text-sm font-semibold",
        STYLES[article],
        className,
      )}
    >
      {article}
    </span>
  );
}
