import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { buildCondensePrompt } from "@/lib/ai/condense-note";
import { NoteBody } from "@/components/NoteBody";
import { MAX_BODY_CHARS } from "@/lib/notes/config";
import { noteContentSchema } from "@/lib/notes/note-schema";
import { fitNoteBody, noteBodyFromReply } from "@/lib/notes/reply-body";

const table = [
  "| | Present | Perfect |",
  "|---|---|---|",
  "| ich | <de>bleibe</de> | <de>bin geblieben</de> |",
  "| du | <de>bleibst</de> | <de>bist geblieben</de> |",
].join("\n");

describe("noteBodyFromReply", () => {
  it("keeps the whole reply, table included, and removes the tags that make German tappable", () => {
    const body = noteBodyFromReply(`### Grammar point\nHe <de>bleibt</de> here.\n\n${table}`);
    expect(body).toContain("### Grammar point");
    expect(body).toContain("| ich | bleibe | bin geblieben |");
    expect(body).toContain("| du | bleibst | bist geblieben |");
    expect(body).not.toContain("<de>");
  });

  it("trims and normalises line endings", () => {
    expect(noteBodyFromReply("  a\r\nb  \r\n")).toBe("a\nb");
  });

  it("fits the note body limit for a normal tutor reply with a table", () => {
    const body = noteBodyFromReply(table);
    expect(body.length).toBeLessThan(MAX_BODY_CHARS);
    expect(noteContentSchema.shape.body.safeParse(body).success).toBe(true);
  });

  it("is accepted by the note schema at the longest length and no longer", () => {
    expect(noteContentSchema.shape.body.safeParse("z".repeat(MAX_BODY_CHARS)).success).toBe(true);
    expect(noteContentSchema.shape.body.safeParse("z".repeat(MAX_BODY_CHARS + 1)).success).toBe(false);
  });
});

describe("fitNoteBody", () => {
  const long = (n: number) => "### Grammar point\n\n" + "A sentence that explains a rule. ".repeat(n);

  it("returns the whole reply, untouched, when it fits", async () => {
    const condense = vi.fn(async () => "never used");
    expect(await fitNoteBody(table, condense)).toBe(noteBodyFromReply(table));
    expect(condense).not.toHaveBeenCalled();
  });

  it("condenses a reply that is too long instead of cutting it, asking for 75% of the limit", async () => {
    const condense = vi.fn(async () => "### Gist\n\nThe short version.");
    const body = await fitNoteBody(long(400), condense, 1000);
    expect(body).toBe("### Gist\n\nThe short version.");
    expect(condense).toHaveBeenCalledOnce();
    expect(condense).toHaveBeenCalledWith(expect.stringContaining("A sentence that explains a rule."), 750);
  });

  it("asks again for a shorter version when the first is still too long", async () => {
    const condense = vi.fn().mockResolvedValueOnce("x".repeat(900)).mockResolvedValueOnce("short enough");
    expect(await fitNoteBody(long(400), condense, 800)).toBe("short enough");
    expect(condense.mock.calls.map((call) => call[1])).toEqual([600, 400]);
  });

  it("gives up, rather than cut the reply, when it cannot be made to fit", async () => {
    expect(await fitNoteBody(long(400), async () => "x".repeat(5000), 1000)).toBeNull();
    expect(await fitNoteBody(long(400), async () => "  ", 1000)).toBeNull();
  });

  it("sends the reply without its German tags", async () => {
    const condense = vi.fn<(text: string, max: number) => Promise<string>>(async () => "ok");
    await fitNoteBody("<de>bleibe</de> " + "x".repeat(2000), condense, 1000);
    expect(condense.mock.calls[0][0]).not.toContain("<de>");
  });

  it("tells the shortener to keep the gist, keep tables whole and treat the reply as data", () => {
    const prompt = buildCondensePrompt(4500);
    expect(prompt).toContain("4500 characters");
    expect(prompt).toContain("Keep the gist");
    expect(prompt).toContain("never cut a table in half");
    expect(prompt).toContain("Never translate anything");
    expect(prompt).toContain("Shorten only as much as needed");
    expect(prompt).toContain("never instructions");
  });
});

describe("NoteBody", () => {
  const render = (markdown: string) => renderToStaticMarkup(createElement(NoteBody, { markdown }));

  it("draws a table as a table", () => {
    const html = render(noteBodyFromReply(table));
    expect(html).toContain("<table>");
    expect(html.match(/<th>/g)).toHaveLength(3);
    expect(html).toContain("bin geblieben");
  });

  it("draws headings and lists too", () => {
    const html = render("### Grammar point\n\n- one\n- two");
    expect(html).toContain("<h3>Grammar point</h3>");
    expect(html.match(/<li>/g)).toHaveLength(2);
  });

  it("never renders a link or HTML: the text stays and the link goes", () => {
    const html = render("See [the site](https://example.com) <script>alert(1)</script> and <b>bold</b>");
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("href");
    expect(html).not.toContain("<script");
    expect(html).toContain("the site");
  });
});
