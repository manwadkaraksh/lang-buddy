import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import TermsPage from "@/app/terms/page";

const html = renderToStaticMarkup(createElement(TermsPage));

describe("the Terms of Use page", () => {
  it("is a real page, not the old placeholder", () => {
    expect(html).toContain("Terms of Use");
    expect(html).not.toMatch(/placeholder/i);
    expect(html.length).toBeGreaterThan(4000);
  });

  it("covers the parts a sign-in provider and a learner expect", () => {
    for (const heading of ["What Lang Buddy is", "Your account", "Using it fairly", "The tutor, translations and speaking scores", "It is free, and it can change", "What we cannot promise", "Ending your account", "Changes to these terms"]) {
      expect(html, heading).toContain(heading);
    }
  });

  it("links to the Privacy Policy and back to sign in, and has one h1 and a heading for every section", () => {
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/login"');
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html.match(/<section/g)?.length).toBe(html.match(/<h2/g)?.length);
  });
});
