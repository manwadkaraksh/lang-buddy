import { z } from "zod";
import { personalNoteSchema } from "@/lib/notes/note-schema";

/** Everything needed to put a deleted personal note back exactly as it was (Undo). */
export const noteSnapshotSchema = personalNoteSchema.extend({
  id: z.string().uuid(),
  source: z.enum(["manual", "chat"]),
  createdAt: z.string().datetime({ offset: true }),
});

export type NoteSnapshot = z.infer<typeof noteSnapshotSchema>;
