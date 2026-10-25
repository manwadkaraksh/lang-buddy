"use client";

import { createContext, useContext } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Drawer } from "vaul";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

/** True inside the phone sheet, which is built on a different library than the centred modal. */
const IsSheetContext = createContext(false);

/** The heading of the open modal, so it is also the dialog's accessible name. */
export function NoteModalTitle({ className, children }: { className?: string; children: React.ReactNode }) {
  const isSheet = useContext(IsSheetContext);
  return isSheet ? (
    <Drawer.Title className={className}>{children}</Drawer.Title>
  ) : (
    <Dialog.Title className={className}>{children}</Dialog.Title>
  );
}

/**
 * The frame around an open or new note: a centred modal on desktop; on phones a near-full-height sheet that can be
 * dragged down (`mobile="sheet"`) or a full screen (`mobile="screen"`, for typing, where dragging would get in the way).
 * It always has a fixed header and footer around a body that scrolls, so a long note never pushes them off screen.
 * Escape, the backdrop and the close button all call `onClose`; focus is trapped and returns to the card that opened it.
 */
export function NoteModal({
  tone,
  mobile,
  size = "wide",
  onClose,
  header,
  footer,
  description,
  children,
}: {
  /** "personal" notes sit on the sticky-note colour. */
  tone: "curated" | "personal";
  mobile: "sheet" | "screen";
  /** "narrow" (32.5rem) is for short forms such as Send feedback; notes use the default. */
  size?: "wide" | "narrow";
  onClose: () => void;
  header: React.ReactNode;
  footer?: React.ReactNode;
  description: string;
  children: React.ReactNode;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const background = tone === "personal" ? "bg-sticky-bg" : "bg-surface";
  const parts = (
    <>
      {header}
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      {footer}
    </>
  );

  if (!isDesktop && mobile === "sheet") {
    return (
      <Drawer.Root open onOpenChange={(open) => !open && onClose()} direction="bottom">
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-40 bg-black/40" />
          <Drawer.Content
            className={cn(
              "fixed inset-x-0 bottom-0 top-8 z-50 flex flex-col rounded-t-sheet border text-ink shadow-lg outline-none",
              background,
              tone === "personal" && "border-sticky-border",
            )}
          >
            <div aria-hidden className="mx-auto mb-1 mt-3 h-1.5 w-12 shrink-0 rounded-full bg-line" />
            <Drawer.Description className="sr-only">{description}</Drawer.Description>
            <IsSheetContext.Provider value>{parts}</IsSheetContext.Provider>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden text-ink outline-none",
            background,
            "max-md:inset-0",
            "md:left-1/2 md:top-1/2 md:max-h-[calc(100dvh-6rem)] md:w-[calc(100%-2rem)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-lg md:border md:shadow-lg",
            size === "narrow" ? "md:max-w-[32.5rem]" : "md:max-w-[47.5rem]",
            tone === "personal" && "md:border-sticky-border",
          )}
        >
          <Dialog.Description className="sr-only">{description}</Dialog.Description>
          {parts}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
