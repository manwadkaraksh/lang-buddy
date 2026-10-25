import { describe, expect, it } from "vitest";
import {
  cleanPage,
  cleanTheme,
  cleanViewport,
  feedbackInputSchema,
  isOverFeedbackLimit,
  lessonlessPage,
  pageLabel,
  MAX_FEEDBACK_CHARS,
  summariseBrowser,
} from "@/lib/feedback/schema";

describe("the feedback form", () => {
  const valid = {
    kind: "bug",
    message: "The Listen button does nothing on lesson 3.",
  };

  it("accepts a kind and a message of 10 to 1,000 characters, and trims the message", () => {
    expect(feedbackInputSchema.parse({ ...valid, message: "   exactly 10   " }).message).toBe("exactly 10");
    expect(
      feedbackInputSchema.safeParse({
        ...valid,
        message: "x".repeat(MAX_FEEDBACK_CHARS),
      }).success,
    ).toBe(true);
  });

  it("refuses a message that is too short, too long or only spaces, and a kind it does not know", () => {
    expect(feedbackInputSchema.safeParse({ ...valid, message: "too short" }).success).toBe(false);
    expect(
      feedbackInputSchema.safeParse({
        ...valid,
        message: "x".repeat(MAX_FEEDBACK_CHARS + 1),
      }).success,
    ).toBe(false);
    expect(feedbackInputSchema.safeParse({ ...valid, message: "           " }).success).toBe(false);
    expect(feedbackInputSchema.safeParse({ ...valid, kind: "complaint" }).success).toBe(false);
  });

  it("does not take an email address or any contact field", () => {
    const parsed = feedbackInputSchema.parse({
      ...valid,
      email: "me@example.com",
      canContact: true,
    });
    expect(Object.keys(parsed).sort()).toEqual(["kind", "message", "page", "theme", "viewport"]);
  });
});

describe("the context the app adds", () => {
  it("keeps only the path of the page", () => {
    expect(cleanPage("/learn/a1-03?lesson=x&token=abc#top")).toBe("/learn/a1-03");
    expect(cleanPage("https://evil.example/path")).toBe("");
    expect(cleanPage("/" + "a".repeat(300)).length).toBe(200);
  });

  it("keeps a window size only if it looks like one, and a theme only if it is light or dark", () => {
    expect(cleanViewport("390x844")).toBe("390x844");
    expect(cleanViewport("390 by 844")).toBe("");
    expect(cleanTheme("dark")).toBe("dark");
    expect(cleanTheme("<script>")).toBe("");
  });

  it("boils a user-agent down to the browser, its major version and the system", () => {
    const chromeWindows = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
    expect(summariseBrowser(chromeWindows)).toBe("Chrome 130 on Windows");
    expect(summariseBrowser(chromeWindows + " Edg/130.0.2849.46")).toBe("Edge 130 on Windows");
    expect(
      summariseBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
      ),
    ).toBe("Safari 17 on iOS");
    expect(summariseBrowser("Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0")).toBe("Firefox 128 on Linux");
    expect(summariseBrowser(null)).toBe("");
    expect(summariseBrowser("curl/8")).toBe("Unknown browser");
  });
});

describe("the hourly limit", () => {
  it("allows five an hour", () => {
    expect(isOverFeedbackLimit(4)).toBe(false);
    expect(isOverFeedbackLimit(5)).toBe(true);
  });
});

describe("the page named in the dialog", () => {
  it("names the tab the learner is on, and a lesson counts as Learn", () => {
    expect(pageLabel("/today")).toBe("Today");
    expect(pageLabel("/learn/a1-13")).toBe("Learn");
    expect(pageLabel("/practice/say")).toBe("Practice");
    expect(pageLabel("/somewhere-else")).toBe("this page");
  });

  it("drops the lesson from the path when the learner removes it from the report", () => {
    expect(lessonlessPage("/learn/a1-13")).toBe("/learn");
    expect(lessonlessPage("/learn/review/m1")).toBe("/learn");
    expect(lessonlessPage("/today")).toBe("/today");
  });
});
