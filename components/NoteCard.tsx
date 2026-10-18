import ReactMarkdown from "react-markdown";
import { Volume2 } from "lucide-react";
import { TappableText } from "@/components/TappableText";
import { Button } from "@/components/ui/button";
import type { Note } from "@/lib/notes/types";

/**
 * One note: topic, title, the rule in one line, the body, examples, exceptions, and the actions
 * the parent passes in (Bookmark for Grammar Guide notes; Edit and Delete for personal ones).
 * Example sentences are tappable German; Play and Quiz me are visible but wait for later milestones.
 */
export function NoteCard({ note, actions }: { note: Note; actions: React.ReactNode }) {
  return (
    <li className="space-y-3 rounded-lg border bg-surface p-4">
      <div className="space-y-1">
        <p className="text-label uppercase text-ink-2">
          <span className="sr-only">Topic: </span>
          {note.topic}
          {note.isSystem && <span> · Grammar Guide</span>}
        </p>
        <h2 className="text-title">{note.title}</h2>
        <p className="font-semibold">{note.rule}</p>
      </div>

      {note.body && (
        <div className="space-y-2 break-words [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
          {/* Notes can't carry real links or HTML: links are dropped and only their text stays. */}
          <ReactMarkdown urlTransform={() => ""} components={{ a: ({ children }) => <>{children}</> }}>
            {note.body}
          </ReactMarkdown>
        </div>
      )}

      {note.examples.length > 0 && (
        <section aria-label="Examples" className="space-y-1">
          <h3 className="text-label uppercase text-ink-2">Examples</h3>
          <ul className="divide-y divide-line">
            {note.examples.map((example, index) => (
              <li key={index} className="flex items-start gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-german break-words">
                    <TappableText text={example.german} source="lesson" />
                  </p>
                  {example.english && <p className="text-ink-2">{example.english}</p>}
                </div>
                {/* Audio arrives in Milestone 5 (8.10). */}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled
                  aria-label={`Play example ${index + 1} (coming soon)`}
                >
                  <Volume2 aria-hidden />
                </Button>
              </li>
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

      <div className="flex flex-wrap items-center gap-2">
        {actions}
        {/* The quiz arrives in Milestone 3 (8.8). */}
        <Button type="button" variant="outline" disabled aria-label={`Quiz me on ${note.title} (coming soon)`}>
          Quiz me
        </Button>
      </div>
    </li>
  );
}
