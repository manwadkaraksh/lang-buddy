/**
 * The tutor wraps German text in <de>...</de> so the app knows which words to make
 * tappable. These helpers turn that into Markdown links (href "de:x") for rendering,
 * or strip the tags for plain text. They are safe to run on a half-streamed reply.
 */

const COMPLETE = /<de>([\s\S]*?)<\/de>/g;
// An opening tag with no closing tag yet, or a tag cut off at the end of the text.
const UNCLOSED_OPEN = /<de>(?![\s\S]*<\/de>)/g;
const CUT_OFF_TAG = /<\/?d?e?>?$|<\/?$/;

export const GERMAN_LINK_HREF = "de:x";

export function stripDeTags(content: string): string {
  return content.replace(COMPLETE, "$1").replace(UNCLOSED_OPEN, "").replace(CUT_OFF_TAG, "");
}

export function deTagsToMarkdown(content: string): string {
  const withLinks = content.replace(COMPLETE, (_match, inner: string) => {
    const label = inner.replace(/[[\]]/g, "");
    return label.trim() ? `[${label}](${GERMAN_LINK_HREF})` : "";
  });
  return withLinks.replace(UNCLOSED_OPEN, "").replace(CUT_OFF_TAG, "");
}
