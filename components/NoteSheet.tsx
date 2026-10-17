"use client";

import { useState } from "react";
import { Drawer } from "vaul";
import { Plus, X } from "lucide-react";
import { saveNote } from "@/app/(app)/collection/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useMediaQuery } from "@/hooks/use-media-query";
import {
  MAX_BODY_CHARS,
  MAX_EXAMPLES,
  MAX_EXAMPLE_CHARS,
  MAX_EXCEPTIONS_CHARS,
  MAX_RULE_CHARS,
  MAX_TITLE_CHARS,
  NOTE_TOPICS,
  type NoteTopic,
} from "@/lib/notes/config";
import type { Note, NoteExample } from "@/lib/notes/types";

const textarea =
  "w-full rounded-md border border-input bg-surface px-3 py-2 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

/**
 * The form for writing or editing a personal note, in a sheet over the list: a bottom sheet on
 * phones, a side panel on desktop. Pass `note` to edit it, or null to write a new one.
 */
export function NoteSheet({
  note,
  onClose,
  onSaved,
}: {
  note: Note | null;
  onClose: () => void;
  onSaved: (note: Note) => void;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [title, setTitle] = useState(note?.title ?? "");
  const [rule, setRule] = useState(note?.rule ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [exceptions, setExceptions] = useState(note?.exceptions ?? "");
  const [topic, setTopic] = useState<NoteTopic>(note?.topic ?? "Other");
  const [examples, setExamples] = useState<NoteExample[]>(note?.examples ?? []);
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  function changeExample(index: number, change: Partial<NoteExample>) {
    setExamples((prev) => prev.map((example, i) => (i === index ? { ...example, ...change } : example)));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setFailed(false);
    const result = await saveNote({
      id: note?.id,
      title,
      rule,
      body,
      exceptions,
      topic,
      // A half-filled row is dropped rather than rejected.
      examples: examples.filter((example) => example.german.trim() !== ""),
    });
    setIsSaving(false);
    if (result.ok) onSaved(result.note);
    else setFailed(true);
  }

  const heading = note ? "Edit note" : "New note";

  return (
    <Drawer.Root open onOpenChange={(open) => !open && onClose()} direction={isDesktop ? "right" : "bottom"}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/30" />
        <Drawer.Content
          className={
            isDesktop
              ? "fixed inset-y-0 right-0 z-50 flex w-[28rem] max-w-full flex-col overflow-y-auto border-l bg-surface p-6 text-ink shadow-lg outline-none"
              : "fixed inset-x-0 bottom-0 z-50 flex max-h-[92svh] flex-col overflow-y-auto rounded-t-sheet border bg-surface p-4 pb-8 text-ink shadow-lg outline-none"
          }
        >
          {!isDesktop && <div aria-hidden className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" />}
          <div className="mb-4 flex items-center justify-between gap-2">
            <Drawer.Title className="text-title">{heading}</Drawer.Title>
            <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close">
              <X aria-hidden />
            </Button>
          </div>
          <Drawer.Description className="sr-only">
            Write a rule in your own words, with examples. It is saved to My notes.
          </Drawer.Description>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="note-title">Title</Label>
              <Input
                id="note-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={MAX_TITLE_CHARS}
                required
                placeholder="For example Dative prepositions"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="note-rule">The rule in one line</Label>
              <Input
                id="note-rule"
                value={rule}
                onChange={(e) => setRule(e.target.value)}
                maxLength={MAX_RULE_CHARS}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="note-topic">Topic</Label>
              <Select id="note-topic" value={topic} onChange={(e) => setTopic(e.target.value as NoteTopic)}>
                {NOTE_TOPICS.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="note-body">Details (optional)</Label>
              <textarea
                id="note-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={MAX_BODY_CHARS}
                rows={4}
                className={textarea}
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Examples (optional)</legend>
              {examples.map((example, index) => (
                <div key={index} className="space-y-2 rounded-md border p-3">
                  <div className="space-y-1">
                    <Label htmlFor={`note-german-${index}`}>German example {index + 1}</Label>
                    <Input
                      id={`note-german-${index}`}
                      lang="de"
                      value={example.german}
                      onChange={(e) => changeExample(index, { german: e.target.value })}
                      maxLength={MAX_EXAMPLE_CHARS}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`note-english-${index}`}>English meaning {index + 1}</Label>
                    <Input
                      id={`note-english-${index}`}
                      value={example.english}
                      onChange={(e) => changeExample(index, { english: e.target.value })}
                      maxLength={MAX_EXAMPLE_CHARS}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setExamples((prev) => prev.filter((_, i) => i !== index))}
                  >
                    Remove example {index + 1}
                  </Button>
                </div>
              ))}
              {examples.length < MAX_EXAMPLES && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setExamples((prev) => [...prev, { german: "", english: "" }])}
                >
                  <Plus aria-hidden /> Add an example
                </Button>
              )}
            </fieldset>

            <div className="space-y-2">
              <Label htmlFor="note-exceptions">Exceptions (optional)</Label>
              <textarea
                id="note-exceptions"
                value={exceptions}
                onChange={(e) => setExceptions(e.target.value)}
                maxLength={MAX_EXCEPTIONS_CHARS}
                rows={2}
                className={textarea}
              />
            </div>

            {failed && (
              <p role="alert" className="text-sm">
                We couldn&apos;t save that note. Check the title and the rule, then try again.
              </p>
            )}

            <div className="flex gap-2">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving…" : "Save note"}
              </Button>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </form>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
