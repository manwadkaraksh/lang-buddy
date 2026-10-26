import { LockedTag } from "@/components/NoteCard";
import { NoteTypeTag } from "@/components/NoteTypeTag";
import { formatNoteDate, lessonTag, topicLabel } from "@/lib/notes/browse";
import type { Note } from "@/lib/notes/types";

/** One note as a compact row (the list view): the title, the topic and lesson, whose it is. The whole row opens the note. */
export function NoteListRow({ note, onOpen }: { note: Note; onOpen: (note: Note, trigger: HTMLButtonElement) => void }) {
  const tag = lessonTag(note);
  return (
    <li className="border-b border-line last:border-b-0">
      <button
        type="button"
        onClick={(event) => onOpen(note, event.currentTarget)}
        aria-label={`${note.isLocked ? "Locked curated" : note.isSystem ? "Curated" : "Personal"} note: ${note.title}${tag ? `, ${tag}` : ""}${note.isLocked ? `, opens after Lesson ${note.lessonNumber}` : `, ${formatNoteDate(note.addedAt)}`}`}
        className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring max-md:px-3"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold leading-snug">{note.title}</span>
          <span className="block truncate text-xs text-ink-2">
            <span className="sr-only">Topic: </span>
            {topicLabel(note.topic)}
            {tag && ` · ${tag}`}
          </span>
        </span>
        {note.isLocked ? <LockedTag className="max-sm:hidden" /> : <NoteTypeTag isSystem={note.isSystem} className="max-sm:hidden" />}
        <time dateTime={note.addedAt} className="shrink-0 whitespace-nowrap text-xs text-ink-2 max-md:hidden">
          {formatNoteDate(note.addedAt)}
        </time>
      </button>
    </li>
  );
}
