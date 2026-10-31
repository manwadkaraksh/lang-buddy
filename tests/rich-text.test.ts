import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RichGloss } from "@/components/learn/GlossaryText";
import { toBlocks } from "@/lib/glossary/rich-text";

describe("toBlocks", () => {
  it("keeps plain text as one paragraph", () => {
    expect(toBlocks([{ text: "Hast du Zeit?" }])).toEqual([{ kind: "p", parts: [{ text: "Hast du Zeit?" }] }]);
  });

  it("turns a lead-in and dashed lines into a paragraph and one list", () => {
    const blocks = toBlocks([{ text: "More examples:\n- Hast du Zeit? (Do you have time?)\n- Wann fährt der Bus?" }]);
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toEqual({ kind: "p", parts: [{ text: "More examples:" }] });
    expect(blocks[1]).toEqual({ kind: "ul", items: [[{ text: "Hast du Zeit? (Do you have time?)" }], [{ text: "Wann fährt der Bus?" }]] });
  });

  it("keeps tappable grammar words inside a bullet", () => {
    const blocks = toBlocks([{ text: "Rules:\n- the " }, { text: "accusative", termId: "accusative" }, { text: " follows" }]);
    expect(blocks[1]).toEqual({ kind: "ul", items: [[{ text: "the " }, { text: "accusative", termId: "accusative" }, { text: " follows" }]] });
  });

  it("does not treat a hyphen inside a word, or a dash with no space, as a bullet", () => {
    expect(toBlocks([{ text: "-ung words, e-mail and -en" }])[0].kind).toBe("p");
    expect(toBlocks([{ text: "A well-known rule" }])[0].kind).toBe("p");
  });
});

describe("RichGloss", () => {
  it("renders plain text as a single paragraph", () => {
    expect(renderToStaticMarkup(createElement(RichGloss, { id: "x", text: "Plain text." }))).toBe("<p>Plain text.</p>");
  });

  it("renders dashed lines as a real list", () => {
    const html = renderToStaticMarkup(createElement(RichGloss, { id: "x", text: "Examples:\n- one\n- two" }));
    expect(html).toContain("<ul");
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain("<p>Examples:</p>");
  });
});
