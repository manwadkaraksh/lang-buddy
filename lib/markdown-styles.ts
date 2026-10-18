/**
 * How Markdown looks wherever the app shows it as written text. "### " headings become small labels, list items
 * become divided rows, and tables get a quiet header row and divided rows. Two densities share one design:
 * - comfortable (notes): body size, generous spacing.
 * - compact (chat replies): a step smaller with tighter spacing, so a long conversation scrolls less. Line spacing
 *   stays at 1.5, the usual minimum for readable body text, and text stays about 16px.
 */
type Density = {
  text: string;
  leading: string;
  blocks: string;
  heading: string;
  row: string;
  cell: string;
};

function markdownStyles({ text, leading, blocks, heading, row, cell }: Density): string {
  return [
    `${blocks} break-words ${text} ${leading}`,
    "[&_h1]:text-title [&_h2]:text-title",
    `${heading} [&_h3]:text-label [&_h3]:uppercase [&_h3]:text-ink-2 [&_h3:first-child]:mt-0`,
    `[&_strong]:font-semibold ${row}`,
    "[&_ul]:list-none [&_ul]:divide-y [&_ul]:divide-line [&_ul]:pl-0",
    "[&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5",
    // On phones table cells wrap (bin / geblieben) so a four-tense table fits; from md up they stay on one line.
    "[&_table]:w-full [&_table]:border-collapse [&_th]:py-2 [&_th]:pr-2 [&_th]:text-left [&_th]:align-middle [&_th]:text-label [&_th]:uppercase [&_th]:text-ink-2 md:[&_th]:whitespace-nowrap md:[&_th]:pr-5",
    `${cell} [&_td]:align-middle [&_td]:pr-2 md:[&_td]:whitespace-nowrap md:[&_td]:pr-5 [&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_td:first-child]:text-ink-2 [&_thead_th:first-child]:w-px`,
  ].join(" ");
}

export const MARKDOWN_STYLES = markdownStyles({
  text: "",
  leading: "leading-relaxed",
  blocks: "space-y-3",
  heading: "[&_h3]:mt-4",
  row: "[&_li]:py-2",
  cell: "[&_td]:py-2 [&_td]:text-[0.875rem] [&_td]:leading-snug md:[&_td]:text-base",
});

export const COMPACT_MARKDOWN_STYLES = markdownStyles({
  text: "text-[0.9375rem]",
  leading: "leading-normal",
  blocks: "space-y-2",
  heading: "[&_h3]:mt-3",
  row: "[&_li]:py-1.5",
  cell: "[&_td]:py-1.5 [&_td]:text-[0.875rem] [&_td]:leading-snug md:[&_td]:text-[0.9375rem]",
});
