import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Board as BoardView } from "@/components/learn/board/Board";
import { compileBoard, isShown, placeAt, placeSpot } from "@/lib/board/layout";
import { PROPS, PROP_NAMES } from "@/lib/board/props";
import { validateBoard } from "@/lib/board/validate";
import { Action, Board } from "@/lib/content/board-schema";
import { Lesson } from "@/lib/content/schema";
import a137 from "@/content/a1/lessons/a1-37.json";

const board = (draw: unknown[], at = "m1") => Board.parse({ moves: [{ at, draw }] });
const still = { live: null, replayKey: 0, showAll: false, canReplay: true, replay() {}, finish() {}, toggleShowAll() {} };

describe("board schema", () => {
  it("accepts every action kind", () => {
    const actions = [
      { do: "write", id: "a", text: "auf", at: [10, 10] },
      { do: "write", id: "b", text: "stehen", at: { after: "a", gap: 2 } },
      { do: "underline", target: "a" }, { do: "circle", target: "a" }, { do: "box", target: "a" }, { do: "strike", target: "a" },
      { do: "arrow", from: "a", to: "b", curve: true, label: "to" }, { do: "move", id: "a", to: [100, 100], path: "arc" },
      { do: "split", after: "a" }, { do: "replace", target: "b", text: "x" }, { do: "pill", id: "p", article: "der", at: [5, 5] },
      { do: "prop", id: "t", name: "table", at: [1, 1] }, { do: "dot", target: "a" }, { do: "motion", from: "a", to: "b" }, { do: "clear" },
    ];
    for (const action of actions) expect(Action.safeParse(action).success, JSON.stringify(action)).toBe(true);
  });

  it("rejects an unknown prop and a prop with no place", () => {
    expect(Action.safeParse({ do: "prop", id: "t", name: "spaceship", at: [1, 1] }).success).toBe(false);
    expect(Action.safeParse({ do: "prop", id: "t", name: "table" }).success).toBe(false);
  });

  it("allows at most 8 board moves", () => {
    const move = { at: "m", draw: [{ do: "write", id: "a", text: "x", at: [1, 1] }] };
    expect(Board.safeParse({ moves: Array(9).fill(move) }).success).toBe(false);
  });
});

describe("validateBoard", () => {
  it("passes a good board", () => {
    expect(validateBoard(board([{ do: "write", id: "a", text: "auf", at: [10, 10] }, { do: "underline", target: "a" }]), ["m1"])).toEqual([]);
  });
  it("flags a reference to something not written yet, a duplicate id, a bad move id and an off-grid point", () => {
    const messages = (b: Board, ids = ["m1"]) => validateBoard(b, ids).map((p) => p.message).join("|");
    expect(messages(board([{ do: "underline", target: "ghost" }]))).toContain("has not been written yet");
    expect(messages(board([{ do: "write", id: "a", text: "x", at: [1, 1] }, { do: "write", id: "a", text: "y", at: [1, 1] }]))).toContain("already used");
    expect(messages(board([{ do: "write", id: "a", text: "x", at: [1, 1] }]), ["other"])).toContain("not a move");
    expect(messages(board([{ do: "write", id: "a", text: "x", at: [700, 10] }]))).toContain("outside");
  });
  it("flags board moves out of walkthrough order", () => {
    const b = Board.parse({ moves: [{ at: "m2", draw: [{ do: "write", id: "a", text: "x", at: [1, 1] }] }, { at: "m1", draw: [{ do: "write", id: "b", text: "y", at: [1, 60] }] }] });
    expect(validateBoard(b, ["m1", "m2"]).some((p) => p.message.includes("must come after"))).toBe(true);
  });
});

describe("placement", () => {
  const table = { x: 100, y: 100, w: 120, h: 90, top: 108, inside: { x: 110, y: 130, w: 60, h: 50 }, face: { x: 100, y: 100, w: 120, h: 90 } };
  const ball = PROPS.ball;
  it("puts things on, under, next to, in, in front of, behind, above and at", () => {
    expect(placeSpot("on", ball, [table])).toEqual([160 - 22, 108 - 44]);
    expect(placeSpot("under", ball, [table])).toEqual([160 - 22, 190 - 44 - 2]);
    expect(placeSpot("next", ball, [table])).toEqual([234, 190 - 44]);
    expect(placeSpot("in", ball, [table])).toEqual([140 - 22, 180 - 44 - 2]);
    expect(placeSpot("front", ball, [table])[1]).toBeGreaterThan(190 - 44);
    expect(placeSpot("behind", ball, [table])[1]).toBeLessThan(190 - 44);
    expect(placeSpot("above", ball, [table])).toEqual([160 - 22, 100 - 44 - 10]);
    expect(placeSpot("at", ball, [table])).toEqual([160 - 22, 145 - 22]);
    expect(placeSpot("between", ball, [table, { ...table, x: 300 }])[0]).toBeCloseTo((160 + 360) / 2 - 22);
  });
  it("places a word after or below another", () => {
    const rectOf = () => ({ x: 10, y: 20, w: 50, h: 40 });
    expect(placeAt({ after: "a", gap: 4, dy: 1 }, rectOf)).toEqual([64, 21]);
    expect(placeAt({ below: "a", dx: 3 }, rectOf)).toEqual([13, 64]);
  });
  it("every prop is a small drawing with strokes", () => {
    for (const name of PROP_NAMES) {
      expect(PROPS[name].strokes.length, name).toBeGreaterThan(0);
      expect(JSON.stringify(PROPS[name]).length, name).toBeLessThan(2048);
    }
  });
});

describe("compileBoard", () => {
  it("shows things from the action that makes them, and moves an item", () => {
    const c = compileBoard(board([{ do: "write", id: "a", text: "auf", at: [10, 10] }, { do: "move", id: "a", to: [200, 50] }, { do: "clear", ids: ["a"] }]));
    const a = c.items[0];
    expect(isShown(a, 0)).toBe(false);
    expect(isShown(a, 1)).toBe(true);
    expect(a.pos.at(-1)).toMatchObject({ x: 200, y: 50 });
    expect(isShown(a, 3)).toBe(false);
  });
  it("keeps one move within about 2.5 seconds", () => {
    const draw = Array.from({ length: 9 }, (_, i) => ({ do: "write", id: `w${i}`, text: "Wortwortwort", at: [10, 10 + i * 30] }));
    const c = compileBoard(board(draw));
    expect(c.delay[8] + c.duration[8]).toBeLessThanOrEqual(2500);
  });
});

describe("Board rendering", () => {
  const lesson = (raw: unknown) => Lesson.parse(raw);
  it.each([["a1-37", a137]])("%s: every move renders its final state with real text and no drawing in the accessibility tree", (_id, raw) => {
    const step = lesson(raw).steps.find((s) => s.type === "walkthrough");
    if (step?.type !== "walkthrough" || !step.board) throw new Error("no board");
    for (let upto = 0; upto <= step.board.moves.length; upto++) {
      const html = renderToStaticMarkup(createElement(BoardView, { board: step.board, upto, playback: still }));
      expect(html).toContain('aria-hidden="true"');
      expect(html).not.toContain("lb-a-write"); // nothing animates when no move is live
    }
  });
  it("animates only the live move", () => {
    const step = lesson(a137).steps.find((s) => s.type === "walkthrough");
    if (step?.type !== "walkthrough" || !step.board) throw new Error("no board");
    const html = renderToStaticMarkup(createElement(BoardView, { board: step.board, upto: 1, playback: { ...still, live: 0 } }));
    expect(html).toContain("lb-a-write");
    expect(html).toContain("Tap to finish");
  });
});
