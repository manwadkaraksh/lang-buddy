"use client";

import { useTheme } from "next-themes";
import { Toaster } from "sonner";

/** Toasts announce through sonner's polite live region. At the top so they clear the bottom navigation. */
export function AppToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      position="top-center"
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      toastOptions={{ classNames: { actionButton: "!min-h-11 !px-4", toast: "font-sans" } }}
    />
  );
}
