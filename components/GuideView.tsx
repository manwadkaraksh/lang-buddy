"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bookmark, BookmarkCheck, Search } from "lucide-react";
import { bookmarkNote, removeBookmark } from "@/app/(app)/collection/actions";
import { NoteCard } from "@/components/NoteCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { NOTE_TOPICS, type NoteTopic } from "@/lib/notes/config";
import type { Note } from "@/lib/notes/types";

/**
 * The Grammar Guide: the app's own notes. Search runs on submit (a plain form that reloads the page
 * with ?q= and ?topic=), so a search can be linked and Back returns to it. Bookmarking copies nothing:
 * it adds the note to My notes.
 */
export function GuideView({
  notes,
  bookmarkedIds,
  query,
  topic,
}: {
  notes: Note[];
  bookmarkedIds: string[];
  query: string;
  topic: NoteTopic | null;
}) {
  const [bookmarked, setBookmarked] = useState(() => new Set(bookmarkedIds));
  const [busyId, setBusyId] = useState<string | null>(null);
  const isFiltering = query.trim() !== "" || topic !== null;

  async function toggle(note: Note) {
    if (busyId) return;
    setBusyId(note.id);
    const isOn = bookmarked.has(note.id);
    const result = await (isOn ? removeBookmark(note.id) : bookmarkNote(note.id));
    setBusyId(null);
    if (!result.ok) {
      toast("We couldn't update that bookmark. Try again.");
      return;
    }
    setBookmarked((prev) => {
      const next = new Set(prev);
      if (isOn) next.delete(note.id);
      else next.add(note.id);
      return next;
    });
    toast(isOn ? "Removed from My notes" : "Added to My notes", { description: note.title, duration: 4000 });
  }

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-german text-title-lg">Grammar Guide</h1>
        <p className="text-ink-2">Short, honest rules for A1, with their exceptions.</p>
      </div>

      <form
        role="search"
        aria-label="Grammar Guide"
        method="get"
        action="/collection"
        className="space-y-3 rounded-lg border bg-surface p-4"
      >
        <input type="hidden" name="view" value="notes" />
        <input type="hidden" name="tab" value="guide" />
        <div className="space-y-2">
          <Label htmlFor="guide-search">Search the Grammar Guide</Label>
          <Input
            id="guide-search"
            name="q"
            type="search"
            autoComplete="off"
            defaultValue={query}
            placeholder="For example dative or plural"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="guide-topic">Topic</Label>
          <Select id="guide-topic" name="topic" defaultValue={topic ?? ""}>
            <option value="">All topics</option>
            {NOTE_TOPICS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit" variant="outline">
          <Search aria-hidden /> Search
        </Button>
      </form>

      <p role="status" className="text-ink-2">
        {notes.length} {notes.length === 1 ? "note" : "notes"}
      </p>

      {notes.length === 0 ? (
        <div className="space-y-2 rounded-lg border bg-surface p-4">
          <p>
            {isFiltering
              ? "No notes match your search. Try a shorter or different word."
              : "The Grammar Guide is empty for now. More notes arrive with the course."}
          </p>
          {isFiltering && (
            <Link
              href="/collection?view=notes&tab=guide"
              className="flex min-h-11 items-center text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              Clear search and topic
            </Link>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => {
            const isOn = bookmarked.has(note.id);
            return (
              <NoteCard
                key={note.id}
                note={note}
                actions={
                  <Button
                    type="button"
                    variant="outline"
                    aria-pressed={isOn}
                    disabled={busyId === note.id}
                    onClick={() => void toggle(note)}
                  >
                    {isOn ? <BookmarkCheck aria-hidden /> : <Bookmark aria-hidden />}
                    Bookmark
                    <span className="sr-only"> {note.title}</span>
                  </Button>
                }
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}
