"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { LockedTag } from "@/components/NoteCard";
import { NoteModal, NoteModalTitle } from "@/components/NoteModal";
import { Button } from "@/components/ui/button";
import { lessonTag, topicLabel } from "@/lib/notes/browse";
import type { Note } from "@/lib/notes/types";

/**
 * What opens in place of a note whose lesson is not finished yet (it has no content, see `lockNotes`): the title, where the
 * note belongs and a link to the lesson. It is reached from a card or from a link in the tutor chat, so it never dead-ends.
 */
export function LockedNoteDialog({ note, onClose }: { note: Note; onClose: () => void }) {
  const tag = lessonTag(note);
  const header = (
    <header className="flex shrink-0 items-center gap-3 border-b border-line px-5 py-3">
      <LockedTag />
      <p className="min-w-0 flex-1 text-sm text-ink-2">
        <span className="text-label uppercase">
          <span className="sr-only">Topic: </span>
          {topicLabel(note.topic)}
        </span>
        {tag && <span> · {tag}</span>}
      </p>
      <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close note">
        <X aria-hidden />
      </Button>
    </header>
  );
  const footer = (
    <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-line px-5 py-3">
      <Button type="button" variant="outline" onClick={onClose}>
        Close
      </Button>
      {note.lessonKey && (
        <Button asChild>
          <Link href={`/learn/${note.lessonKey}`}>Go to Lesson {note.lessonNumber}</Link>
        </Button>
      )}
    </footer>
  );

  return (
    <NoteModal tone="curated" mobile="sheet" onClose={onClose} header={header} footer={footer} description={`A curated note that opens after Lesson ${note.lessonNumber}.`}>
      <div className="space-y-3 px-5 py-5">
        <NoteModalTitle className="text-title-lg">{note.title}</NoteModalTitle>
        <p>This note opens when you finish Lesson {note.lessonNumber}. It explains what that lesson teaches, so it is more useful after you have met the words in the story.</p>
      </div>
    </NoteModal>
  );
}
