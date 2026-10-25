"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Bug, Check, ChevronDown, Info, Lightbulb, MessageCircle, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { sendFeedback } from "@/app/(app)/actions";
import { FormError } from "@/components/form-error";
import { NoteModal, NoteModalTitle } from "@/components/NoteModal";
import { Button } from "@/components/ui/button";
import {
  FEEDBACK_ERROR_COPY,
  FEEDBACK_KIND_LABELS,
  FEEDBACK_KINDS,
  lessonlessPage,
  MAX_FEEDBACK_CHARS,
  MIN_FEEDBACK_CHARS,
  pageLabel,
  type FeedbackKind,
} from "@/lib/feedback/schema";
import { cn } from "@/lib/utils";

const KIND_ICONS: Record<FeedbackKind, LucideIcon> = { bug: Bug, idea: Lightbulb, other: MessageCircle };

const PLACEHOLDERS: Record<FeedbackKind, string> = {
  bug: "What did you do, and what happened instead?",
  idea: "What would make Lang Buddy better for you?",
  other: "Tell us anything.",
};

/** The counter appears only when the limit is near. */
const COUNTER_FROM = 900;

/**
 * "Send feedback" (PRD 8.14), opened from the account menu or from a lesson. A centred modal on desktop and a bottom sheet on
 * phones (the Notes frame). Only the body scrolls. Escape, the backdrop and the close button ask before throwing away typed text.
 * When opened from a lesson, `lesson` names it and it is sent with the report unless the learner removes it. No chat text, words,
 * notes, recordings or email address is ever added.
 */
export function FeedbackDialog({ onClose, lesson }: { onClose: () => void; lesson?: { label: string } }) {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const [kind, setKind] = useState<FeedbackKind>("bug");
  const [message, setMessage] = useState("");
  const [isLessonAttached, setIsLessonAttached] = useState(true);
  const [error, setError] = useState<{ text: string; canRetry: boolean } | null>(null);
  const [isWhatsSentOpen, setIsWhatsSentOpen] = useState(false);
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const [isSending, startSending] = useTransition();
  const field = useRef<HTMLTextAreaElement>(null);
  const keepWriting = useRef<HTMLButtonElement>(null);
  const chips = useRef<Record<string, HTMLButtonElement | null>>({});
  const ids = { help: useId(), error: useId(), sent: useId(), count: useId() };

  const hasLesson = lesson !== undefined && isLessonAttached;
  const isDirty = message.trim() !== "";

  // Focus starts on the chosen chip, not on the close button.
  useEffect(() => {
    const timer = setTimeout(() => chips.current.bug?.focus(), 0);
    return () => clearTimeout(timer);
  }, []);

  function requestClose() {
    if (isDirty && !isSending) {
      setIsConfirmingDiscard(true);
      // Move focus to the safe choice once the prompt has appeared.
      setTimeout(() => keepWriting.current?.focus(), 0);
    } else {
      onClose();
    }
  }

  function chooseKind(next: FeedbackKind, moveFocus = false) {
    setKind(next);
    if (moveFocus) chips.current[next]?.focus();
  }

  function onChipKeyDown(event: React.KeyboardEvent, current: FeedbackKind) {
    const index = FEEDBACK_KINDS.indexOf(current);
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    chooseKind(FEEDBACK_KINDS[(index + step + FEEDBACK_KINDS.length) % FEEDBACK_KINDS.length], true);
  }

  function submit() {
    if (isSending) return;
    if (message.trim().length < MIN_FEEDBACK_CHARS) {
      setError({ text: FEEDBACK_ERROR_COPY.invalid, canRetry: false });
      field.current?.focus();
      return;
    }
    setError(null);
    startSending(async () => {
      let result;
      try {
        result = await sendFeedback({
          kind,
          message,
          page: lesson && !isLessonAttached ? lessonlessPage(pathname) : pathname,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          theme: resolvedTheme ?? "",
        });
      } catch {
        result = { ok: false as const, reason: "busy" as const };
      }
      if (result.ok) {
        toast("Thanks, your feedback was sent.", { duration: 4000 });
        onClose();
      } else {
        setError({ text: FEEDBACK_ERROR_COPY[result.reason], canRetry: result.reason === "busy" });
      }
    });
  }

  const hasError = error !== null;

  const header = (
    <header className="flex shrink-0 items-center justify-between gap-3 px-5 pb-1 pt-3 md:pt-4">
      <NoteModalTitle className="text-title">Send feedback</NoteModalTitle>
      <Button type="button" variant="ghost" size="icon" onClick={requestClose} aria-label="Close">
        <X aria-hidden />
      </Button>
    </header>
  );

  const footer = (
    <footer className="shrink-0 border-t border-line">
      {isConfirmingDiscard && (
        <div
          role="group"
          aria-label="Discard what you wrote?"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-secondary px-5 py-3"
        >
          <p className="font-semibold">Discard what you wrote?</p>
          <div className="flex gap-2">
            <Button ref={keepWriting} type="button" variant="outline" onClick={() => setIsConfirmingDiscard(false)}>
              Keep writing
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>
              Discard
            </Button>
          </div>
        </div>
      )}
      <div className="flex items-center justify-end gap-3 px-5 py-3 max-md:[&>button]:flex-1">
        <Button type="button" variant="outline" onClick={requestClose}>
          Cancel
        </Button>
        <Button type="button" onClick={submit} disabled={isSending}>
          {isSending ? "Sending…" : "Send feedback"}
        </Button>
      </div>
    </footer>
  );

  return (
    <NoteModal
      tone="curated"
      mobile="sheet"
      size="narrow"
      onClose={requestClose}
      header={header}
      footer={footer}
      description="Tell us what is broken, share an idea, or send anything else. Please do not include passwords or personal details."
    >
      <div className="space-y-5 px-5 pb-5 pt-3">
        <div className="space-y-2">
          <p id="feedback-kind-label" className="text-label uppercase text-ink-2">
            What is it about?
          </p>
          <div role="radiogroup" aria-labelledby="feedback-kind-label" className="flex flex-wrap gap-2">
            {FEEDBACK_KINDS.map((value) => {
              const Icon = KIND_ICONS[value];
              const isSelected = kind === value;
              return (
                <button
                  key={value}
                  ref={(node) => {
                    chips.current[value] = node;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  // One tab stop for the group: the chosen chip. Arrow keys move between them.
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => chooseKind(value)}
                  onKeyDown={(event) => onChipKeyDown(event, value)}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors duration-200",
                    "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                    isSelected ? "border-brand-ink bg-brand-wash text-brand-ink" : "border-line bg-surface text-ink hover:bg-secondary/50",
                  )}
                >
                  <Icon aria-hidden size={16} />
                  {FEEDBACK_KIND_LABELS[value]}
                  {isSelected && <Check aria-hidden size={16} />}
                </button>
              );
            })}
          </div>
        </div>

        {lesson && isLessonAttached && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-ink-2">About</span>
            <span className="inline-flex min-h-8 items-center gap-1 rounded-full bg-secondary pl-3 text-sm font-medium">
              {lesson.label}
              <button
                type="button"
                onClick={() => setIsLessonAttached(false)}
                aria-label={`Remove ${lesson.label} from this report`}
                className="grid size-11 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring max-md:-my-2"
              >
                <X aria-hidden size={14} />
              </button>
            </span>
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="feedback-message" className="text-label uppercase text-ink-2">
            Your message
          </label>
          <textarea
            id="feedback-message"
            ref={field}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (error && !error.canRetry) setError(null);
            }}
            maxLength={MAX_FEEDBACK_CHARS}
            rows={5}
            aria-invalid={hasError}
            aria-describedby={[ids.help, hasError ? ids.error : null, message.length > COUNTER_FROM ? ids.count : null].filter(Boolean).join(" ")}
            placeholder={PLACEHOLDERS[kind]}
            className={cn(
              "min-h-32 w-full resize-y rounded-md border bg-surface px-4 py-3 text-base placeholder:text-ink-2/80 focus-visible:border-ring focus-visible:outline-none",
              hasError ? "border-ink" : "border-line",
            )}
          />
          {message.length > COUNTER_FROM && (
            <p id={ids.count} className="text-right text-sm text-ink-2">
              {message.length} / {MAX_FEEDBACK_CHARS}
            </p>
          )}
          <div className="flex flex-wrap items-start gap-2">
            <div className="min-w-0 flex-1">
              <FormError id={ids.error}>{error?.text}</FormError>
            </div>
            {error?.canRetry && (
              <Button type="button" variant="outline" size="sm" onClick={submit} disabled={isSending}>
                Retry
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-2 rounded-md bg-secondary px-4 py-3 text-sm text-ink-2">
          <p id={ids.help} className="flex items-start gap-2">
            <Info aria-hidden size={16} className="mt-0.5 shrink-0" />
            <span>We add a few details to help us fix things. Please don&apos;t include passwords or personal details.</span>
          </p>
          <button
            type="button"
            aria-expanded={isWhatsSentOpen}
            aria-controls={ids.sent}
            onClick={() => setIsWhatsSentOpen((open) => !open)}
            className="ml-6 inline-flex min-h-11 items-center gap-1 rounded-full font-semibold text-brand-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            What&apos;s sent?
            <ChevronDown
              aria-hidden
              size={16}
              className={cn("transition-transform duration-200 motion-reduce:transition-none", isWhatsSentOpen && "rotate-180")}
            />
          </button>
          <ul id={ids.sent} hidden={!isWhatsSentOpen} className="ml-6 list-disc space-y-1 pl-5 text-ink-2">
            <li>The page you&apos;re on ({pageLabel(pathname)})</li>
            <li>Your browser and window size, and whether you use light or dark</li>
            {lesson && <li>The lesson, {hasLesson ? "attached above" : "removed"}</li>}
          </ul>
        </div>
      </div>
    </NoteModal>
  );
}
