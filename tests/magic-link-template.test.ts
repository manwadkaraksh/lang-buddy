import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync("supabase/templates/magic-link.html", "utf8");

/** WCAG relative luminance and contrast ratio of two #rrggbb colours. */
function contrast(foreground: string, background: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

describe("the sign-in email template", () => {
  it("builds the link the app's confirm route understands, in the button and again as plain text", () => {
    const link = "{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email";
    expect(html.split(link).length - 1).toBeGreaterThanOrEqual(3); // button href, link href, visible text
    expect(html).toContain("Sign in to Lang Buddy");
  });

  it("shows the 6-digit code large, above the button, and in the hidden preview line", () => {
    const code = "{{ .Token }}";
    expect(html.split(code).length - 1).toBeGreaterThanOrEqual(2); // the big code and the preview text
    expect(html.indexOf(code, html.indexOf("</div>"))).toBeLessThan(html.indexOf("Sign in to Lang Buddy"));
    expect(html).toContain("Enter this code in the Lang Buddy window you have open");
  });

  it("uses only the placeholders Supabase fills in", () => {
    const placeholders = new Set(html.match(/\{\{[^}]+\}\}/g)?.map((p) => p.replace(/\s+/g, " ")));
    expect([...placeholders].sort()).toEqual(["{{ .SiteURL }}", "{{ .Token }}", "{{ .TokenHash }}"]);
  });

  it("has the app's green look and none of the old yellow and serif look", () => {
    expect(html).toContain("#2B7A55");
    expect(html).not.toMatch(/#E9B633|Georgia|(?<!sans-)serif/i);
  });

  it("needs nothing from outside: no linked stylesheet, no web font download, no script", () => {
    expect(html).not.toMatch(/<link\b|@import|<script\b|fonts\.googleapis/i);
  });

  it("marks the German greeting as German and keeps the image decorative", () => {
    expect(html).toMatch(/<p lang="de"[^>]*>Willkommen!<\/p>/);
    expect(html).toMatch(/<img [^>]*alt=""/);
  });

  it("keeps text readable: every text and background pair it uses meets 4.5:1", () => {
    const pairs: [string, string, string][] = [
      ["button", "#FFFFFF", "#2B7A55"],
      ["heading", "#101110", "#FFFFFF"],
      ["body text", "#55574F", "#FFFFFF"],
      ["note", "#55574F", "#E3F1E9"],
      ["code", "#101110", "#E3F1E9"],
      ["dark mode code", "#F2F4F0", "#17281F"],
      ["link", "#1F6B49", "#FFFFFF"],
      ["dark mode heading", "#F2F4F0", "#181C1A"],
      ["dark mode body text", "#A9AFA8", "#181C1A"],
      ["dark mode link", "#6FCB9C", "#181C1A"],
      ["dark mode note", "#A9AFA8", "#17281F"],
    ];
    for (const [name, foreground, background] of pairs) {
      expect(contrast(foreground, background), name).toBeGreaterThanOrEqual(4.5);
    }
  });
});
