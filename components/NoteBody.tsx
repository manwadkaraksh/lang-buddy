import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { MarkdownTable } from "@/components/MarkdownTable";
import { MARKDOWN_STYLES } from "@/lib/markdown-styles";

/**
 * The body of a note: Markdown with tables, headings and lists, styled like a tutor reply. A note can come
 * from the learner, from the Grammar Guide or from a saved tutor reply, so links and HTML are never rendered:
 * a link is dropped and only its text stays.
 */
export function NoteBody({ markdown }: { markdown: string }) {
  return (
    <div className={MARKDOWN_STYLES}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={() => ""}
        components={{ a: ({ children }) => <>{children}</>, table: MarkdownTable }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
