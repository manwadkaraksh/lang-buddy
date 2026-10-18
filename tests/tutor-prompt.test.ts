import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { describe, expect, it } from "vitest";
import { buildTutorSystemPrompt } from "@/lib/ai/prompts";
import { conjugationMessage } from "@/lib/words/conjugation-link";
import { deTagsToMarkdown } from "@/lib/words/de-tags";

describe("the tutor prompt and tables", () => {
  const prompt = buildTutorSystemPrompt("A1");

  it("uses a table only when the answer really is a grid", () => {
    expect(prompt).toContain("Use a table only when the answer really is a grid");
    expect(prompt).toContain("a conjugation or declension");
    expect(prompt).toContain("If you are not sure it is a grid, use sentences");
    expect(prompt).not.toContain("Do not use tables");
    expect(prompt).not.toContain("Prefer a table over sentences");
  });

  it("answers a simple question in one or two short sentences, never in a table", () => {
    expect(prompt).toContain("Answer a simple question in one or two short sentences, with no table, no headings and no bullet list");
    expect(prompt).toContain("how to say a word or phrase");
    expect(prompt).toContain("Never use a table for one word, one translation, one rule or one example");
  });

  it("gives the word by word breakdown as a table", () => {
    expect(prompt).toContain("A table with the columns German, English and Details");
  });

  it("answers the conjugation message with one table and nothing else", () => {
    // The prompt quotes the exact message the Dictionary link sends, so the two cannot drift apart.
    expect(prompt).toContain(conjugationMessage("VERB"));
    expect(prompt).toContain("one Markdown table and nothing else");
    expect(prompt).toContain("No heading, no introduction, no notes, no closing remark");
    expect(prompt).not.toContain("do not call suggest_note");
    for (const tense of ["Present", "Simple past", "Perfect", "Future"]) expect(prompt).toContain(tense);
    for (const pronoun of ["ich", "du", "er/sie/es", "wir", "ihr", "sie/Sie"]) expect(prompt).toContain(pronoun);
  });

  it("offers to save the conjugation table as a note", () => {
    expect(prompt).toContain('call suggest_note once with a draft: title "Conjugation of VERB"');
    expect(prompt).toContain("topic Verbs");
    expect(prompt).toContain("Do not mention the note in your text");
  });

  it("still asks for German to be tagged inside table cells", () => {
    expect(prompt).toContain("table cells");
  });
});

describe("rendering a conjugation table", () => {
  const reply = [
    "| | Present | Perfect |",
    "| --- | --- | --- |",
    "| ich | <de>bleibe</de> | <de>bin geblieben</de> |",
    "| du | <de>bleibst</de> | <de>bist geblieben</de> |",
  ].join("\n");

  const html = renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: [remarkGfm] }, deTagsToMarkdown(reply)));

  it("becomes a real table with a header row and one row per pronoun", () => {
    expect(html).toContain("<table>");
    expect(html.match(/<th>/g)).toHaveLength(3);
    expect(html.match(/<tbody><tr>/g)).toHaveLength(1);
    expect(html.match(/<tr>/g)).toHaveLength(3);
  });

  it("keeps the verb forms so they can be made tappable", () => {
    expect(html).toContain("bleibe");
    expect(html).toContain("bin geblieben");
  });

  it("is only text without the table plugin, so the plugin is what draws the table", () => {
    const plain = renderToStaticMarkup(createElement(ReactMarkdown, null, deTagsToMarkdown(reply)));
    expect(plain).not.toContain("<table>");
  });
});
