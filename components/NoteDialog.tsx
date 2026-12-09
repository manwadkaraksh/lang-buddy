"use client";

import Link from "next/link";
import { Trash2, X } from "lucide-react";
import { ListenButton, PAIRED_ICON_WIDTH } from "@/components/ListenButton";
import { SayItButton, SayItPanel } from "@/components/SayIt";
import { useSayIt } from "@/hooks/use-say-it";
import { NoteBody } from "@/components/NoteBody";
import { NoteModal, NoteModalTitle } from "@/components/NoteModal";
import { NoteTypeTag } from "@/components/NoteTypeTag";
import { TappableText } from "@/components/TappableText";
import { WrittenText } from "@/components/learn/WrittenText";
import { Button } from "@/components/ui/button";
import { formatNoteDate, lessonTag, readMinutes, topicLabel } from "@/lib/notes/browse";
import { isNoteQuizzable } from "@/lib/quiz/note-questions";
import { castName, leadOf } from "@/lib/content/cast-names";
import type { Note } from "@/lib/notes/types";
import { cn } from "@/lib/utils";
import { useState } from "react";

/**
 * An open note: a fixed header (type, topic, date, reading time, close), the full note in a scrolling body, and a
 * fixed footer. Curated notes are read-only. A personal note can be edited or deleted; delete has no confirmation
 * (the toast offers Undo instead). German in examples is tappable.
 */
export function NoteDialog({
  note,
  onClose,
  onEdit,
  onDelete,
}: {
  note: Note;
  onClose: () => void;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
}) {
  const date = formatNoteDate(note.addedAt);
  const minutes = `${readMinutes(note)} min read`;
  // Only a note with example sentences or a conjugation table can be quizzed.
  const quizLink = isNoteQuizzable(note) ? (
    <Button asChild variant="outline">
      <Link href={`/practice?note=${note.id}`}>
        Quiz me<span className="sr-only"> on {note.title}</span>
      </Link>
    </Button>
  ) : null;

  const header = (
    <header className="flex shrink-0 items-center gap-3 border-b border-line px-5 py-3">
      <NoteTypeTag isSystem={note.isSystem} label={note.isSystem ? "Curated by Lang Buddy" : "Personal note"} />
      <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 text-sm text-ink-2 max-md:hidden">
        <span className="text-label uppercase">
          <span className="sr-only">Topic: </span>
          {topicLabel(note.topic)}
        </span>
        {lessonTag(note) && <span>{lessonTag(note)}</span>}
        <time dateTime={note.addedAt}>{date}</time>
        <span>· {minutes}</span>
      </p>
      <p className="min-w-0 flex-1 text-sm text-ink-2 md:hidden">
        {lessonTag(note) ? `${lessonTag(note)} · ` : ""}
        {minutes}
      </p>
      <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close note">
        <X aria-hidden />
      </Button>
    </header>
  );

  const footer = note.isSystem ? (
    <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-5 py-3">
      <p className="text-sm text-ink-2">Curated notes are read-only.</p>
      <div className="flex gap-2">
        {quizLink}
        <Button type="button" variant="outline" onClick={onClose} className="max-md:hidden">
          Close
        </Button>
      </div>
    </footer>
  ) : (
    <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-5 py-3">
      <Button type="button" variant="ghost" onClick={() => onDelete(note)}>
        <Trash2 aria-hidden /> Delete<span className="sr-only"> {note.title}</span>
      </Button>
      <div className="flex gap-2">
        {quizLink}
        <Button type="button" variant="outline" onClick={() => onEdit(note)}>
          Edit<span className="sr-only"> {note.title}</span>
        </Button>
        <Button type="button" variant="outline" onClick={onClose} className="max-md:hidden">
          Close
        </Button>
      </div>
    </footer>
  );

  return (
    <NoteModal
      tone={note.isSystem ? "curated" : "personal"}
      mobile="sheet"
      onClose={onClose}
      header={header}
      footer={footer}
      description={`${note.isSystem ? "A curated note by Lang Buddy" : "Your personal note"}. ${minutes}.`}
    >
      <div className="space-y-4 px-5 py-5">
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-ink-2 md:hidden">
          <span className="text-label uppercase">
            <span className="sr-only">Topic: </span>
            {topicLabel(note.topic)}
          </span>
          <time dateTime={note.addedAt}>{date}</time>
        </p>

        <NoteModalTitle className="text-title-lg">{note.title}</NoteModalTitle>
        {note.rule && <p className="text-lg font-semibold leading-snug">{note.rule}</p>}
        {note.body && (
          <div className="[&_ul>li]:relative [&_ul>li]:pl-5 [&_ul>li]:before:absolute [&_ul>li]:before:left-1 [&_ul>li]:before:text-ink-2 [&_ul>li]:before:content-['•']">
            <NoteBody markdown={note.body} />
          </div>
        )}

        {note.written.length > 0 && <ExamTexts note={note} />}

        {note.examples.length > 0 && (
          <section aria-label="Examples" className="space-y-1">
            <h3 className="text-label uppercase text-ink-2">Examples</h3>
            <ul className="divide-y divide-line">
              {note.examples.map((example, index) => (
                <NoteExample key={index} german={example.german} english={example.english} lessonId={note.lessonKey ?? undefined} />
              ))}
            </ul>
          </section>
        )}

        {note.exceptions && (
          <section aria-label="Exceptions" className="space-y-1 rounded-md bg-brand-wash p-3">
            <h3 className="text-label uppercase text-ink-2">Watch out</h3>
            <p className="break-words">{note.exceptions}</p>
          </section>
        )}
      </div>
    </NoteModal>
  );
}

/** One example sentence in a note: the German (tappable), the English, and Listen and Say it. */
function NoteExample({ german, english, lessonId }: { german: string; english?: string | null; lessonId?: string }) {
  const sayIt = useSayIt(german, lessonId);
  return (
    <li className="py-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-german break-words">
            <TappableText text={german} source="lesson" />
          </p>
          {english && <p className="text-ink-2">{english}</p>}
        </div>
        <span className="-mr-2 flex shrink-0">
          <ListenButton request={{ text: german }} label={german} className={cn("text-ink-2", PAIRED_ICON_WIDTH)} />
          <SayItButton sayIt={sayIt} label={german} className={cn("text-ink-2", PAIRED_ICON_WIDTH)} />
        </span>
      </div>
      <SayItPanel sayIt={sayIt} text={german} />
    </li>
  );
}

/**
 * The lesson's email, letter, text messages or form in its real shape, to revise for the exam's writing part. English is
 * hidden at first, so the learner can test their reading; Listen reads each text in the writer's voice.
 */
function ExamTexts({ note }: { note: Note }) {
  const [showEnglish, setShowEnglish] = useState(false);
  return (
    <section aria-labelledby={`${note.id}-texts`} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h3 id={`${note.id}-texts`} className="text-label uppercase text-ink-2">
          The text from the lesson
        </h3>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={showEnglish} onChange={() => setShowEnglish((value) => !value)} className="size-5 accent-brand" />
          Show English
        </label>
      </div>
      {note.written.map((written, index) => (
        <WrittenText key={index} written={written} showEnglish={showEnglish} nameOf={castName} lead={leadOf(note.lessonKey)} canListen />
      ))}
    </section>
  );
}
