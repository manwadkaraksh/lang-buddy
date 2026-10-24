import { Button } from "@/components/ui/button";
import { windowStatus } from "@/lib/collection/window";

/**
 * The end of a long list: how many are shown, and a real button for the next page (not endless scrolling, so keyboard and
 * screen-reader users keep their place and can reach the footer). Renders nothing when everything is already shown.
 */
export function ShowMore({
  shown,
  total,
  size,
  noun,
  onShowMore,
}: {
  shown: number;
  total: number;
  size: number;
  noun: { one: string; many: string };
  onShowMore: () => void;
}) {
  const status = windowStatus(shown, total, noun);
  if (!status) return null;
  const next = Math.min(size, total - shown);
  return (
    <div className="flex flex-col items-center gap-3 pt-2">
      <p role="status" className="text-sm text-ink-2">
        {status}
      </p>
      <Button type="button" variant="outline" onClick={onShowMore}>
        Show {next.toLocaleString("en")} more
      </Button>
    </div>
  );
}
