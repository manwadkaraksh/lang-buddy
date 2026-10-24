import { describe, expect, it } from "vitest";
import { arcPoint, formatClock, isNight, periodWord, presetsFor, skyPhase, ARC } from "@/components/learn/player/widgets/sky";

describe("the sky for the clock step", () => {
  it("changes sky at fixed hours", () => {
    expect(skyPhase(5)).toBe("dawn");
    expect(skyPhase(8)).toBe("day");
    expect(skyPhase(16.75)).toBe("day");
    expect(skyPhase(17)).toBe("dusk");
    expect(skyPhase(20)).toBe("night");
  });

  it("names the time of day and switches to the moon at 20:00", () => {
    expect([6, 12, 16, 20, 22].map(periodWord)).toEqual(["Morning", "Afternoon", "Afternoon", "Evening", "Night"]);
    expect(isNight(19.75)).toBe(false);
    expect(isNight(20)).toBe(true);
  });

  it("writes the time with two digits and carries rounded minutes", () => {
    expect(formatClock(5)).toBe("05:00");
    expect(formatClock(8.25)).toBe("08:15");
    expect(formatClock(23)).toBe("23:00");
    expect(formatClock(9.999)).toBe("10:00");
  });

  it("puts the sun on the left end, the top and the right end of the arc", () => {
    const start = arcPoint(5, 5, 23);
    const middle = arcPoint(14, 5, 23);
    const end = arcPoint(23, 5, 23);
    expect(start.x).toBeCloseTo(ARC.cx - ARC.radius);
    expect(start.y).toBeCloseTo(ARC.cy);
    expect(middle.x).toBeCloseTo(ARC.cx);
    expect(middle.y).toBeCloseTo(ARC.cy - ARC.radius);
    expect(end.x).toBeCloseTo(ARC.cx + ARC.radius);
    expect(end.y).toBeCloseTo(ARC.cy);
  });

  it("keeps the sun on the arc for an hour outside the range", () => {
    expect(arcPoint(1, 5, 23).x).toBeCloseTo(ARC.cx - ARC.radius);
    expect(arcPoint(30, 5, 23).x).toBeCloseTo(ARC.cx + ARC.radius);
  });

  it("uses the lesson's presets, or one time in the middle of each band", () => {
    const bands = [{ until: 11, de: "Guten Morgen" }, { until: 18, de: "Guten Tag" }, { until: 23, de: "Guten Abend" }];
    expect(presetsFor(bands, 5, [{ hour: 8, label: "Bakery" }])).toEqual([{ hour: 8, label: "Bakery" }]);
    expect(presetsFor(bands, 5, undefined)).toEqual([
      { hour: 8, label: "Guten Morgen" },
      { hour: 15, label: "Guten Tag" },
      { hour: 21, label: "Guten Abend" },
    ]);
  });
});
