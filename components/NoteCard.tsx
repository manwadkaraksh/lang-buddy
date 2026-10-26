import { Lock } from "lucide-react";
import { NoteTypeTag } from "@/components/NoteTypeTag";
import { formatNoteDate, lessonTag, notePreview, topicLabel } from "@/lib/notes/browse";
import type { Note } from "@/lib/notes/types";
import { cn } from "@/lib/utils";

/**
 * A preview of one note in the grid; the whole card is one button that opens the note. A curated note is a normal
 * card; a personal note is a pale yellow sticky note with a folded corner. The full text is only in the open note.
 */
export function NoteCard({ note, onOpen }: { note: Note; onOpen: (note: Note, trigger: HTMLButtonElement) => void }) {
  const date = formatNoteDate(note.addedAt);
  return (
    <li>
      <button
        type="button"
        onClick={(event) => onOpen(note, event.currentTarget)}
        aria-label={`${note.isLocked ? "Locked curated" : note.isSystem ? "Curated" : "Personal"} note: ${note.title}${lessonTag(note) ? `, ${lessonTag(note)}` : ""}${note.isLocked ? `, opens after Lesson ${note.lessonNumber}` : `, ${date}`}`}
        className={cn(
          "relative flex h-full w-full flex-col overflow-hidden rounded-md border p-5 text-left transition-[transform,box-shadow] duration-200 max-md:p-3",
          "hover:shadow-md motion-safe:hover:-translate-y-0.5",
          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          note.isLocked ? "border-dashed bg-background" : note.isSystem ? "bg-surface" : "border-sticky-border bg-sticky-bg",
        )}
      >
        {!note.isSystem && (
          <span
            aria-hidden
            className="absolute right-0 top-0 size-[22px] bg-[linear-gradient(225deg,hsl(var(--background))_50%,hsl(var(--sticky-border))_50%)]"
          />
        )}
        <span className={cn("flex items-center justify-between gap-2", !note.isSystem && "md:pr-4")}>
          {note.isLocked ? <LockedTag /> : <NoteTypeTag isSystem={note.isSystem} />}
          <time dateTime={note.addedAt} className="shrink-0 whitespace-nowrap text-xs text-ink-2 max-md:hidden">
            {date}
          </time>
        </span>
        <span className="mt-4 block text-label uppercase text-ink-2 max-md:hidden">
          <span className="sr-only">Topic: </span>
          {topicLabel(note.topic)}
          {note.lessonNumber !== null && <> · Lesson {note.lessonNumber}</>}
        </span>
        <span className="mt-2 block truncate text-base font-bold leading-snug md:mt-1 md:text-[1.0625rem]">{note.title}</span>
        <span className="mt-2 line-clamp-4 break-words text-[0.8125rem] leading-[1.55] text-ink-2 md:text-sm md:leading-[1.55]">
          {note.isLocked ? `Opens after you finish Lesson ${note.lessonNumber}.` : notePreview(note)}
        </span>
        <time dateTime={note.addedAt} className="mt-auto block whitespace-nowrap pt-3 text-xs text-ink-2 md:hidden">
          {date}
        </time>
      </button>
    </li>
  );
}

/** The pill on a note whose lesson is not finished yet: a lock and the word, so it never relies on the dashed edge alone. */
export function LockedTag({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-ink-2", className)}>
      <Lock aria-hidden className="size-3.5" />
      Locked
    </span>
  );
}
