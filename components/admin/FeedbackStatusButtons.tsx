"use client";

import { useState, useTransition } from "react";
import { setFeedbackStatus } from "@/app/admin/feedback/actions";
import { BUTTON_OUTLINE, FOCUS } from "@/components/admin/styles";
import { cn } from "@/lib/utils";

type Status = "new" | "seen" | "done";

const NEXT: Record<Status, { status: Status; label: string }[]> = {
  new: [
    { status: "seen", label: "Mark as seen" },
    { status: "done", label: "Mark as done" },
  ],
  seen: [
    { status: "done", label: "Mark as done" },
    { status: "new", label: "Mark as new" },
  ],
  done: [{ status: "new", label: "Reopen" }],
};

/** The status changes that make sense from the current one. The list re-renders from the server when a change is saved. */
export function FeedbackStatusButtons({ id, status, onChange }: { id: string; status: Status; onChange?: (status: Status) => void }) {
  const [isPending, startTransition] = useTransition();
  const [hasFailed, setFailed] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {NEXT[status].map((option) => (
        <button
          key={option.status}
          type="button"
          disabled={isPending}
          className={cn(BUTTON_OUTLINE, FOCUS)}
          onClick={() =>
            startTransition(async () => {
              const result = await setFeedbackStatus({ id, status: option.status });
              setFailed(!result.ok);
              if (result.ok) onChange?.(option.status);
            })
          }
        >
          {option.label}
        </button>
      ))}
      <span role="status" className="text-sm text-[var(--a-ink-2)]">
        {hasFailed ? "Could not save. Try again." : ""}
      </span>
    </div>
  );
}
