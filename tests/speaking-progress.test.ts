import { describe, expect, it } from "vitest";
import { MIN_TRIES_FOR_CHART, summariseSpeaking, triesScore, type SpeakingRow } from "@/lib/progress/speaking";

const row = (at: string, pron: number, text = "Guten Morgen, ich heiße Maya", accuracy = pron): SpeakingRow => ({ created_at: at, pron_score: pron, accuracy, reference_text: text });

// "Today" is Wednesday 28 October 2026 in Berlin; its week started Monday 26 October, the week before on 19 October.
const TZ = "Europe/Berlin";
const TODAY = "2026-10-28";

describe("speaking progress", () => {
  it("counts a sentence by its overall score and a single word by its accuracy", () => {
    expect(triesScore(row("2026-10-28T10:00:00Z", 80, "Guten Morgen", 60))).toBe(80);
    expect(triesScore(row("2026-10-28T10:00:00Z", 10, "Wasser", 90))).toBe(90);
  });

  it("says where to start before there are three tries", () => {
    expect(MIN_TRIES_FOR_CHART).toBe(3);
    const summary = summariseSpeaking([row("2026-10-28T10:00:00Z", 70), row("2026-10-27T10:00:00Z", 60)], TZ, TODAY);
    expect(summary.total).toBe(2);
    expect(summary.sentence).toMatch(/Say a few sentences/);
  });

  it("averages by week, oldest first, and compares this week with the last week that had tries", () => {
    const rows = [
      row("2026-10-20T09:00:00Z", 40),
      row("2026-10-21T09:00:00Z", 50), // week of 19 Oct: average 45
      row("2026-10-27T09:00:00Z", 60),
      row("2026-10-28T09:00:00Z", 80), // week of 26 Oct: average 70
    ];
    const summary = summariseSpeaking(rows, TZ, TODAY);
    expect(summary.weeks).toEqual([
      { start: "2026-10-19", tries: 2, average: 45 },
      { start: "2026-10-26", tries: 2, average: 70 },
    ]);
    expect(summary.sentence).toBe("This week: 2 tries, average 70, up from 45.");
  });

  it("is kind when the average dips, and notes when it is about the same", () => {
    const dip = summariseSpeaking([row("2026-10-20T09:00:00Z", 80), row("2026-10-21T09:00:00Z", 80), row("2026-10-27T09:00:00Z", 50)], TZ, TODAY);
    expect(dip.sentence).toBe("This week: 1 try, average 50, down from 80, which is normal: every try helps.");
    const same = summariseSpeaking([row("2026-10-20T09:00:00Z", 60), row("2026-10-21T09:00:00Z", 60), row("2026-10-27T09:00:00Z", 61)], TZ, TODAY);
    expect(same.sentence).toBe("This week: 1 try, average 61, about the same as before (60).");
  });

  it("invites a sentence when nothing was said this week", () => {
    const summary = summariseSpeaking([row("2026-10-12T09:00:00Z", 60), row("2026-10-13T09:00:00Z", 60), row("2026-10-14T09:00:00Z", 60)], TZ, TODAY);
    expect(summary.sentence).toMatch(/not said anything this week/);
  });

  it("puts a late Sunday evening in the learner's own week, not UTC's", () => {
    // 23:30 UTC on Sunday 25 Oct is already Monday 26 Oct in Berlin (UTC+1 after the clocks change).
    const summary = summariseSpeaking([row("2026-10-25T23:30:00Z", 70), row("2026-10-27T09:00:00Z", 70), row("2026-10-28T09:00:00Z", 70)], TZ, TODAY);
    expect(summary.weeks).toEqual([{ start: "2026-10-26", tries: 3, average: 70 }]);
  });
});
