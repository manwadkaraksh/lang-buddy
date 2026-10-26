"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { deleteNote, restoreNote } from "@/app/(app)/collection/actions";
import { FilterChips } from "@/components/FilterChips";
import { NoteCard } from "@/components/NoteCard";
import { LockedNoteDialog } from "@/components/LockedNoteDialog";
import { NoteDialog } from "@/components/NoteDialog";
import { NoteEditor } from "@/components/NoteEditor";
import { NoteFilters } from "@/components/NoteFilters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NoteListRow } from "@/components/NoteListRow";
import { ShowMore } from "@/components/ShowMore";
import { VIEW_MODES, ViewToggle } from "@/components/ViewToggle";
import { Select } from "@/components/ui/select";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useStoredChoice } from "@/hooks/use-stored-choice";
import { useWindowedList } from "@/hooks/use-windowed-list";
import { WINDOW_SIZE } from "@/lib/collection/window";
import {
  NOTE_SORT_OPTIONS,
  NO_NOTE_BROWSE,
  appliedNoteFilters,
  browseNotes,
  clearNoteFilters,
  countByOrigin,
  noteBrowseParams,
  noteTopics,
  withoutNoteFilter,
  type CourseIndex,
  type NoteBrowse,
  type NoteSort,
} from "@/lib/notes/browse";
import type { Note } from "@/lib/notes/types";

const countLabel = (count: number) => `${count} ${count === 1 ? "note" : "notes"}`;

/**
 * The Notes view of the Collection tab: curated notes from Lang Buddy and the learner's own personal notes in
 * one grid of previews. Search, filters and sort are kept in the URL. A card opens the full note; New note and
 * Edit open the editor. `switcher` is the Words | Notes switch (beside the title on desktop, above it on phones).
 */
export function NotesView({
  initialNotes,
  initialBrowse,
  openNoteId,
  course,
  switcher,
}: {
  initialNotes: Note[];
  initialBrowse: NoteBrowse;
  /** A note to open as soon as the page loads (a link from the tutor chat). */
  openNoteId: string | null;
  /** Modules and lessons for the Module and Lesson filters. */
  course: CourseIndex;
  switcher: React.ReactNode;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [notes, setNotes] = useState(initialNotes);
  const [browse, setBrowse] = useState(initialBrowse);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [openNote, setOpenNote] = useState<Note | null>(null);
  // undefined = editor closed, null = writing a new note, a note = editing it
  const [editing, setEditing] = useState<Note | null | undefined>(undefined);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  // What had focus when a note or the editor opened, so closing returns the learner to the same place.
  const returnFocusTo = useRef<HTMLElement | null>(null);

  const visible = useMemo(() => browseNotes(notes, browse), [notes, browse]);
  // Search, filters and sort run on every note first; only then is the result cut to one page at a time.
  const pageSize = isDesktop ? WINDOW_SIZE.desktop : WINDOW_SIZE.phone;
  const page = useWindowedList(visible, JSON.stringify(browse), pageSize);
  const [view, setView] = useStoredChoice("lb-notes-view", VIEW_MODES, "cards");
  const originCounts = useMemo(() => countByOrigin(notes), [notes]);
  const applied = appliedNoteFilters(browse, course);
  const topics = useMemo(() => noteTopics(notes), [notes]);
  const lockedCount = useMemo(() => notes.filter((note) => note.isLocked).length, [notes]);
  const isFiltering = browse.query.trim() !== "" || applied.length > 0;

  // Keep the choices in the address bar, so a reload or a shared link shows the same list.
  useEffect(() => {
    const params = new URLSearchParams({ view: "notes", ...noteBrowseParams(browse) });
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?${params.toString()}`);
  }, [browse]);

  // Opened after the first render, so the server and the browser agree on what the page looks like.
  useEffect(() => {
    if (!openNoteId) return;
    const note = initialNotes.find((n) => n.id === openNoteId);
    if (note) setTimeout(() => setOpenNote(note), 0);
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function focusBack() {
    setTimeout(() => {
      const target = returnFocusTo.current;
      (target && document.contains(target) ? target : summaryRef.current)?.focus();
    }, 0);
  }

  function handleSaved(note: Note, wasEdit: boolean) {
    setNotes((prev) => [note, ...prev.filter((n) => n.id !== note.id)]);
    setEditing(undefined);
    if (wasEdit) {
      setOpenNote(note);
      toast("Note updated.", { duration: 4000 });
      return;
    }
    // A new note goes first. If the current choices would hide it, show everything again.
    if (browseNotes([note], browse).length === 0 || browse.sort !== "newest") setBrowse(NO_NOTE_BROWSE);
    toast("Note saved.", { duration: 4000 });
    focusBack();
  }

  async function handleDelete(note: Note) {
    const result = await deleteNote(note.id);
    if (!result.ok) {
      toast("We couldn't delete that note. Try again.");
      return;
    }
    setOpenNote(null);
    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    // The card that had focus is gone, so keep keyboard users in the list.
    setTimeout(() => summaryRef.current?.focus(), 0);

    toast(`Deleted "${note.title}".`, {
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

  function openFrom(note: Note, trigger: HTMLButtonElement) {
    returnFocusTo.current = trigger;
    setOpenNote(note);
  }

  function newNote() {
    returnFocusTo.current = document.activeElement as HTMLElement | null;
    setEditing(null);
  }

  return (
    <section className="space-y-4">
      {/* The switch comes first so it sits above the title on phones; on desktop the row is reversed to put it at the right. */}
      <header className="flex flex-col gap-4 md:flex-row-reverse md:items-end md:justify-between">
        <div className="max-md:[&>nav]:flex max-md:[&_a]:flex-1">{switcher}</div>
        <div className="flex items-center justify-between gap-3 md:block">
          <div className="flex items-baseline gap-3 md:block">
            <div>
              <h1 className="font-german text-title-lg">Notes</h1>
              <p className="hidden text-ink-2 md:block">
                Curated grammar rules from Lang Buddy and your own personal notes, in one place.
              </p>
            </div>
            <p aria-hidden className="text-ink-2 md:hidden">
              {countLabel(visible.length)}
            </p>
          </div>
          <Button type="button" variant="outline" onClick={newNote} className="md:hidden">
            <Plus aria-hidden /> New note
          </Button>
        </div>
      </header>

      <div className="flex items-center gap-2 md:max-lg:flex-wrap md:gap-3">
        <div className="relative min-w-0 flex-1 md:max-lg:basis-full">
          <Label htmlFor="note-search" className="sr-only">
            Search notes
          </Label>
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-2" />
          <Input
            id="note-search"
            type="search"
            autoComplete="off"
            value={browse.query}
            onChange={(e) => setBrowse((prev) => ({ ...prev, query: e.target.value }))}
            placeholder={isDesktop ? "Search notes, for example dative or plural" : "Search notes"}
            className="pl-11"
          />
        </div>
        <NoteFilters
          open={isFilterOpen}
          onOpenChange={setIsFilterOpen}
          activeCount={applied.length}
          browse={browse}
          onChange={setBrowse}
          onReset={() => setBrowse((prev) => clearNoteFilters(prev))}
          topics={topics}
          course={course}
          originCounts={originCounts}
          total={notes.length}
          resultCount={visible.length}
        />
        <div className="hidden md:block">
          <Label htmlFor="note-sort" className="sr-only">
            Sort by
          </Label>
          <Select
            id="note-sort"
            value={browse.sort}
            options={NOTE_SORT_OPTIONS}
            onValueChange={(value) => setBrowse((prev) => ({ ...prev, sort: value as NoteSort }))}
            className="w-44"
          />
        </div>
        <Button type="button" onClick={newNote} className="hidden h-12 md:inline-flex">
          <Plus aria-hidden /> New note
        </Button>
      </div>

      {lockedCount > 0 && (
        <p className="text-sm text-ink-2">
          {lockedCount} {lockedCount === 1 ? "note is" : "notes are"} locked. Each opens when you finish its lesson.
        </p>
      )}

      {applied.length > 0 && (
        <FilterChips
          filters={applied}
          max={isDesktop ? 4 : 2}
          onRemove={(key) => setBrowse((prev) => withoutNoteFilter(prev, key))}
          onClear={() => setBrowse((prev) => clearNoteFilters(prev))}
          onShowAll={() => setIsFilterOpen(true)}
          count={countLabel(visible.length)}
        />
      )}

      {/* Announces the new count whenever search or filters change; also where focus lands after a delete. */}
      <p ref={summaryRef} tabIndex={-1} role="status" className="sr-only">
        {countLabel(visible.length)}
        {isFiltering && ` of ${notes.length}`}
      </p>

      {notes.length === 0 ? (
        <div className="space-y-2 rounded-lg border bg-surface p-4">
          <p>No notes yet. Write your first note.</p>
          <Button type="button" variant="outline" onClick={newNote}>
            <Plus aria-hidden /> New note
          </Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="space-y-3 rounded-lg border bg-surface p-4">
          <p>No notes match these filters.</p>
          <Button type="button" variant="outline" onClick={() => setBrowse((prev) => ({ ...NO_NOTE_BROWSE, sort: prev.sort }))}>
            Show all notes
          </Button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <p aria-hidden className="text-sm text-ink-2 max-md:hidden">
              {countLabel(visible.length)}
            </p>
            <div className="ml-auto">
              <ViewToggle value={view} onChange={setView} />
            </div>
          </div>
          {view === "cards" ? (
            <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] md:gap-4">
              {page.shown.map((note) => (
                <NoteCard key={note.id} note={note} onOpen={openFrom} />
              ))}
            </ul>
          ) : (
            <ul className="overflow-hidden rounded-lg border border-line bg-surface">
              {page.shown.map((note) => (
                <NoteListRow key={note.id} note={note} onOpen={openFrom} />
              ))}
            </ul>
          )}
          <ShowMore shown={page.shown.length} total={page.total} size={pageSize} noun={{ one: "note", many: "notes" }} onShowMore={page.showMore} />
        </>
      )}

      {openNote?.isLocked && editing === undefined && (
        <LockedNoteDialog
          note={openNote}
          onClose={() => {
            setOpenNote(null);
            focusBack();
          }}
        />
      )}
      {openNote && !openNote.isLocked && editing === undefined && (
        <NoteDialog
          note={openNote}
          onClose={() => {
            setOpenNote(null);
            focusBack();
          }}
          onEdit={(note) => {
            setOpenNote(null);
            setEditing(note);
          }}
          onDelete={(note) => void handleDelete(note)}
        />
      )}
      {editing !== undefined && (
        <NoteEditor
          note={editing}
          onClose={() => {
            setEditing(undefined);
            focusBack();
          }}
          onSaved={handleSaved}
        />
      )}
    </section>
  );
}
