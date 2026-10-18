"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteNote, removeBookmark, restoreNote } from "@/app/(app)/collection/actions";
import { NoteCard } from "@/components/NoteCard";
import { NoteSheet } from "@/components/NoteSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { NOTE_TOPICS } from "@/lib/notes/config";
import { filterNotes } from "@/lib/notes/search";
import type { Note } from "@/lib/notes/types";

/** My notes: the learner's own notes plus the Grammar Guide notes they bookmarked. */
export function MyNotesView({ initialNotes }: { initialNotes: Note[] }) {
  const [notes, setNotes] = useState(initialNotes);
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  // undefined = sheet closed, null = writing a new note, a note = editing it
  const [editing, setEditing] = useState<Note | null | undefined>(undefined);
  const summaryRef = useRef<HTMLParagraphElement>(null);

  const visible = useMemo(() => filterNotes(notes, query, topic), [notes, query, topic]);
  const isFiltering = query.trim() !== "" || topic !== "all";

  function handleSaved(note: Note) {
    setNotes((prev) => [note, ...prev.filter((n) => n.id !== note.id)]);
    setEditing(undefined);
    toast(editing ? "Note updated" : "Note saved", { description: note.title, duration: 4000 });
  }

  async function handleDelete(note: Note) {
    const result = await deleteNote(note.id);
    if (!result.ok) {
      toast("We couldn't delete that note. Try again.");
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    // The button that had focus is gone, so keep keyboard users in the list.
    summaryRef.current?.focus();

    toast("Note deleted", {
      description: note.title,
      duration: 6000,
      action: {
        label: "Undo",
        onClick: async () => {
          const restored = await restoreNote(result.snapshot);
          if (restored.ok) setNotes((prev) => [note, ...prev]);
          else toast("We couldn't bring that note back. You can write it again.");
        },
      },
    });
  }

  async function handleRemoveBookmark(note: Note) {
    const result = await removeBookmark(note.id);
    if (!result.ok) {
      toast("We couldn't remove that bookmark. Try again.");
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    summaryRef.current?.focus();
    toast("Removed from My notes", { description: note.title, duration: 4000 });
  }

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-german text-title-lg">My notes</h1>
          <p className="text-ink-2">Your own notes and the Grammar Guide notes you bookmarked.</p>
        </div>
        <Button type="button" onClick={() => setEditing(null)}>
          <Plus aria-hidden /> New note
        </Button>
      </div>

      {notes.length === 0 ? (
        <div className="space-y-2 rounded-lg border bg-surface p-4">
          <p>Bookmark a Grammar Guide note, or write your own.</p>
          <Link
            href="/collection?view=notes&tab=guide"
            className="flex min-h-11 items-center text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            Open the Grammar Guide
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-3 rounded-lg border bg-surface p-4 sm:grid-cols-[2fr_1fr]">
            <div className="space-y-2">
              <Label htmlFor="notes-search">Search your notes</Label>
              <Input
                id="notes-search"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes-topic">Topic</Label>
              <Select id="notes-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option value="all">All topics</option>
                {NOTE_TOPICS.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <p ref={summaryRef} tabIndex={-1} role="status" className="text-ink-2 outline-none">
            {visible.length} {visible.length === 1 ? "note" : "notes"}
            {isFiltering && ` of ${notes.length}`}
          </p>

          {visible.length === 0 ? (
            <div className="space-y-2 rounded-lg border bg-surface p-4">
              <p>No notes match your search.</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setTopic("all");
                }}
              >
                Clear search and topic
              </Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {visible.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  actions={
                    note.isSystem ? (
                      <Button type="button" variant="outline" onClick={() => void handleRemoveBookmark(note)}>
                        Remove bookmark<span className="sr-only"> {note.title}</span>
                      </Button>
                    ) : (
                      <>
                        <Button type="button" variant="outline" onClick={() => setEditing(note)}>
                          <Pencil aria-hidden /> Edit<span className="sr-only"> {note.title}</span>
                        </Button>
                        <Button type="button" variant="outline" onClick={() => void handleDelete(note)}>
                          <Trash2 aria-hidden /> Delete<span className="sr-only"> {note.title}</span>
                        </Button>
                      </>
                    )
                  }
                />
              ))}
            </ul>
          )}
        </>
      )}

      {editing !== undefined && (
        <NoteSheet note={editing} onClose={() => setEditing(undefined)} onSaved={handleSaved} />
      )}
    </section>
  );
}
