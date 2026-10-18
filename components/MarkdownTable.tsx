/** A Markdown table inside written text: a wide one scrolls inside its card instead of stretching the page. */
export function MarkdownTable({ children }: { children?: React.ReactNode }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table>{children}</table>
    </div>
  );
}
