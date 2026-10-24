"use client";

import { useEffect, useRef } from "react";
import { Drawer } from "vaul";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

export const sectionLabel = "text-label uppercase text-ink-2";
export const focusRing =
  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

/** One choice in a grid of options, with a count (Nouns 7, Cases 3). */
export function FilterOptionButton({
  label,
  count,
  isSelected,
  onClick,
}: {
  label: string;
  count: number;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onClick}
      className={cn(
        "flex min-h-11 items-center justify-between gap-2 rounded-md border px-3 text-left text-sm font-semibold transition-colors",
        focusRing,
        isSelected ? "border-brand bg-brand-wash text-brand-ink" : "border-line bg-surface hover:bg-accent",
      )}
    >
      {label}
      <span className={cn("text-xs font-medium", isSelected ? "text-brand-ink" : "text-ink-2")}>{count}</span>
    </button>
  );
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** How many filters are on, shown on the button. */
  activeCount: number;
  onReset: () => void;
  /** The footer button, for example "Show 7 words". It closes the panel. */
  doneLabel: string;
  /** Desktop footer button style; on phones the sheet's button is always the filled one. */
  desktopDoneVariant?: "default" | "outline";
  /** The sections. `isSheet` is true in the phone sheet, where Sort is shown too. */
  children: (isSheet: boolean) => React.ReactNode;
};

function Panel({
  onReset,
  onClose,
  doneLabel,
  isSheet,
  desktopDoneVariant,
  children,
}: Pick<Props, "onReset" | "doneLabel" | "desktopDoneVariant" | "children"> & { onClose: () => void; isSheet: boolean }) {
  const Heading = isSheet ? Drawer.Title : "h2";
  return (
    <>
      <div className="flex items-center justify-between gap-2 px-5 pb-2 pt-1 md:pt-4">
        <Heading className="text-title">Filters</Heading>
        <button
          type="button"
          onClick={onReset}
          className={cn(
            "relative px-1 text-sm font-semibold text-ink-2 hover:text-ink after:absolute after:-inset-y-3 after:-inset-x-1 after:content-['']",
            focusRing,
          )}
        >
          Reset
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-3">{children(isSheet)}</div>
      <div className="border-t border-line p-4">
        <Button
          type="button"
          variant={isSheet ? "default" : (desktopDoneVariant ?? "default")}
          className="w-full"
          onClick={onClose}
        >
          {doneLabel}
        </Button>
      </div>
    </>
  );
}

/**
 * The Filters button and its panel, shared by Words and Notes: a popover under the button on desktop and a bottom
 * sheet on phones. Open state lives in the parent so the "+N more" chip can open it too. The sections come in as children.
 */
export function FilterPopover({ open, onOpenChange, activeCount, onReset, doneLabel, desktopDoneVariant, children }: Props) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const isPopoverOpen = open && isDesktop;

  function close() {
    onOpenChange(false);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!isPopoverOpen) return;
    popoverRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Element;
      // A Select's list is drawn outside this panel (so it can float above it). Choosing from it is still inside the panel;
      // closing here would remove the Select before the choice registers, and the filter would never apply.
      if (target.closest("[data-radix-popper-content-wrapper]")) return;
      if (!wrapperRef.current?.contains(target)) onOpenChange(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
    // close() only calls stable refs and the parent's setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPopoverOpen]);

  const panel = { onReset, onClose: close, doneLabel, desktopDoneVariant, children };

  return (
    <div ref={wrapperRef} className="relative">
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => onOpenChange(!open)}
        className={cn(
          "relative h-12 w-12 px-0 text-base md:w-auto md:px-5",
          activeCount > 0 && "border-brand bg-brand-wash text-brand-ink hover:bg-brand-wash",
        )}
      >
        <SlidersHorizontal aria-hidden />
        <span className="sr-only md:not-sr-only">Filters</span>
        {activeCount > 0 && (
          <>
            <span
              aria-hidden
              className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground md:static md:size-6"
            >
              {activeCount}
            </span>
            <span className="sr-only">, {activeCount} applied</span>
          </>
        )}
      </Button>

      {isPopoverOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Filters"
          tabIndex={-1}
          className="absolute left-0 top-full z-30 mt-2 flex lg:left-auto lg:right-0 max-h-[min(36rem,calc(100dvh-12rem))] w-[23.75rem] max-w-[calc(100vw-2rem)] flex-col rounded-lg border bg-surface text-ink shadow-lg outline-none"
        >
          <Panel {...panel} isSheet={false} />
        </div>
      )}

      {open && !isDesktop && (
        <Drawer.Root open onOpenChange={(next) => !next && onOpenChange(false)} direction="bottom">
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-40 bg-black/30" />
            <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[80svh] flex-col rounded-t-sheet border bg-surface pt-3 text-ink shadow-lg outline-none">
              <div aria-hidden className="mx-auto mb-2 h-1.5 w-12 shrink-0 rounded-full bg-line" />
              <Drawer.Description className="sr-only">Narrow the list by the options below.</Drawer.Description>
              <Panel {...panel} isSheet />
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      )}
    </div>
  );
}
