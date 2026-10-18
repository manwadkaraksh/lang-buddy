"use client";

import { useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Bold, Heading, Italic, List, X } from "lucide-react";
import { saveNote } from "@/app/(app)/collection/actions";
import { NoteModal, NoteModalTitle } from "@/components/NoteModal";
import { NoteTypeTag } from "@/components/NoteTypeTag";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { formatNoteDate, topicLabel } from "@/lib/notes/browse";
import { MAX_BODY_CHARS, MAX_TITLE_CHARS, NOTE_TOPICS, type NoteTopic } from "@/lib/notes/config";
import { applyFormat, type FormatKind } from "@/lib/notes/format";
import type { Note } from "@/lib/notes/types";

const TOOLS: { kind: FormatKind; label: string; Icon: typeof Bold }[] = [
  { kind: "bold", label: "Bold", Icon: Bold },
  { kind: "italic", label: "Italic", Icon: Italic },
  { kind: "bullet", label: "Bulleted list", Icon: List },
  { kind: "heading", label: "Heading", Icon: Heading },
];

/** A title for a note whose title was left empty: the first line of the text. */
const titleFrom = (body: string) => body.trim().split("\n")[0].replace(/^[#*\->\s]+/, "").slice(0, MAX_TITLE_CHARS).trim();

/**
 * Writing a new personal note, or editing one. Always a sticky note. It has a title, a topic and a body with a small
 * formatting toolbar (Markdown underneath; a line starting with "- " is a bullet). Saving needs a title or some text.
 * Editing keeps the rule line, examples and exceptions an older note may have; they are shown in the open note.
 * Leaving with unsaved text asks first, with a small prompt in the note, not a browser alert.
 */
export function NoteEditor({
  note,
  onClose,
  onSaved,
}: {
  note: Note | null;
  onClose: () => void;
  onSaved: (note: Note, wasEdit: boolean) => void;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [title, setTitle] = useState(note?.title ?? "");
  const [topic, setTopic] = useState<NoteTopic>(note?.topic ?? "Other");
  const [body, setBody] = useState(note?.body ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const keepEditing = useRef<HTMLButtonElement>(null);

  const canSave = (title.trim() !== "" || body.trim() !== "") && !isSaving;
  const isDirty = title !== (note?.title ?? "") || body !== (note?.body ?? "") || topic !== (note?.topic ?? "Other");
  const date = formatNoteDate(note?.addedAt ?? new Date().toISOString());

  function requestClose() {
    if (isDirty && (title.trim() !== "" || body.trim() !== "")) {
      setIsConfirmingDiscard(true);
      // Move focus to the safe choice once the prompt has appeared.
      setTimeout(() => keepEditing.current?.focus(), 0);
    } else {
      onClose();
    }
  }

  function format(kind: FormatKind) {
    const field = textarea.current;
    if (!field) return;
    const result = applyFormat(body, field.selectionStart, field.selectionEnd, kind);
    setBody(result.text);
    // Put the cursor back after React has written the new text.
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(result.start, result.end);
    });
  }

  async function handleSave() {
    if (!canSave) return;
    setIsSaving(true);
    setFailed(false);
    const result = await saveNote({
      id: note?.id,
      title: title.trim() || titleFrom(body),
      rule: note?.rule ?? "",
      body,
      examples: note?.examples ?? [],
      exceptions: note?.exceptions ?? "",
      topic,
    });
    setIsSaving(false);
    if (result.ok) onSaved(result.note, note !== null);
    else setFailed(true);
  }

  const saveButton = (
    <Button type="button" onClick={() => void handleSave()} disabled={!canSave}>
      {isSaving ? "Saving…" : "Save note"}
    </Button>
  );
  const helper = canSave ? "" : "Add a title or some text to save";

  const header = (
    <header className="shrink-0 border-b border-sticky-border">
      {/* Phones: a top bar with Cancel, the name of the screen and Save. */}
      <div className="flex items-center justify-between gap-2 px-2 py-2 md:hidden">
        <Button type="button" variant="ghost" onClick={requestClose}>
          Cancel
        </Button>
        <p aria-hidden className="text-base font-bold">
          {note ? "Edit note" : "New note"}
        </p>
        <Button type="button" onClick={() => void handleSave()} disabled={!canSave}>
          {isSaving ? "Saving…" : "Save"}
        </Button>
      </div>
      <div className="flex items-center gap-3 px-5 py-3 max-md:py-2">
        <NoteModalTitle className="sr-only">{note ? "Edit note" : "New note"}</NoteModalTitle>
        <NoteTypeTag isSystem={false} label={note ? "Personal note" : "New personal note"} />
        <time dateTime={note?.addedAt} className="flex-1 text-sm text-ink-2">
          {date}
        </time>
        <Button type="button" variant="ghost" size="icon" onClick={requestClose} aria-label="Close editor" className="max-md:hidden">
          <X aria-hidden />
        </Button>
      </div>
    </header>
  );

  const footer = (
    <footer className="shrink-0 border-t border-sticky-border">
      {isConfirmingDiscard && (
        <div
          role="group"
          aria-label="Discard this note?"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-sticky-border bg-sticky-tag-bg px-5 py-2 text-sticky-tag-text"
        >
          <p className="font-semibold">Discard what you wrote?</p>
          <div className="flex gap-2">
            <Button ref={keepEditing} type="button" variant="outline" onClick={() => setIsConfirmingDiscard(false)}>
              Keep editing
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>
              Discard
            </Button>
          </div>
        </div>
      )}
      <div className="flex items-center gap-3 px-5 py-3 max-md:hidden">
        <p className="flex-1 text-sm text-ink-2" role={failed ? "alert" : undefined}>
          {failed ? "We couldn't save that note. Try again." : helper}
        </p>
        <Button type="button" variant="outline" onClick={requestClose}>
          Cancel
        </Button>
        {saveButton}
      </div>
    </footer>
  );

  return (
    <NoteModal
      tone="personal"
      mobile="screen"
      onClose={requestClose}
      header={header}
      footer={footer}
      description="Write a personal note with a title, a topic and some text. Leave empty to cancel."
    >
      <div className="flex min-h-full flex-col gap-3 px-5 py-4 max-md:h-full">
        <div>
          <label htmlFor="note-title" className="sr-only">
            Title
          </label>
          <input
            id="note-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={MAX_TITLE_CHARS}
            placeholder={isDesktop ? "Title, for example: My trick for dative" : "Title"}
            className="w-full bg-transparent text-title-lg placeholder:text-ink-2/70 focus-visible:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="note-topic" className="text-label uppercase text-ink-2">
            Topic
          </label>
          <Select
            id="note-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value as NoteTopic)}
            className="h-11 w-auto border-sticky-border"
          >
            {NOTE_TOPICS.map((value) => (
              <option key={value} value={value}>
                {topicLabel(value)}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex min-h-[16rem] flex-1 flex-col md:rounded-md md:border md:border-sticky-border md:bg-surface">
          {/* Above the text on desktop; pinned to the bottom of the screen on phones. */}
          <div
            role="toolbar"
            aria-label="Formatting"
            className="flex items-center gap-1 border-sticky-border max-md:order-last max-md:border-t max-md:pt-1 md:border-b md:px-2"
          >
            {TOOLS.map(({ kind, label, Icon }) => (
              <Button key={kind} type="button" variant="ghost" size="icon" aria-label={label} onClick={() => format(kind)}>
                <Icon aria-hidden />
              </Button>
            ))}
            <p className="ml-auto text-xs text-ink-2 md:hidden" role={failed ? "alert" : undefined}>
              {failed ? "Couldn't save. Try again." : helper}
            </p>
          </div>
          <label htmlFor="note-body" className="sr-only">
            Note text
          </label>
          <textarea
            id="note-body"
            ref={textarea}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={MAX_BODY_CHARS}
            placeholder="Write your note. Start a line with - for a bullet point."
            className="min-h-40 flex-1 resize-none bg-transparent py-2 placeholder:text-ink-2/80 focus-visible:outline-none md:px-4 md:py-3"
          />
        </div>
        <p className="text-sm text-ink-2 max-md:hidden">
          Tip: write German with its English meaning. You can tap any German word later to look it up.
        </p>
      </div>
    </NoteModal>
  );
}
