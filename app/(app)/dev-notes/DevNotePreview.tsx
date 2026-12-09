"use client";

import Link from "next/link";
import { NoteDialog } from "@/components/NoteDialog";
import type { Note } from "@/lib/notes/types";

/** Opens one note as the Notes screen would, with links to the others. Dev only. */
export function DevNotePreview({ note, keys }: { note: Note; keys: string[] }) {
  return (
    <div className="space-y-4 p-6">
      <nav aria-label="Dev note picker" className="flex flex-wrap gap-3">
        {keys.map((key) => (
          <Link key={key} href={`/dev-notes?key=${key}`} className="underline">
            {key}
          </Link>
        ))}
      </nav>
      <NoteDialog note={note} onClose={() => {}} onEdit={() => {}} onDelete={() => {}} />
    </div>
  );
}
