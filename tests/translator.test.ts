import { afterEach, describe, expect, it, vi } from "vitest";
import { buildTranslateSystemPrompt } from "@/lib/ai/translate";
import { translationSchema, type TranslationResult } from "@/lib/ai/translate-schema";
import { isOverHourlyLimit } from "@/lib/ai/rate-limit";
import { TRANSLATIONS_PER_HOUR, parseDirection } from "@/lib/translator/config";
import { toTranslateResponse } from "@/lib/translator/normalize";
import { fetchTranslation } from "@/lib/translator/translate-client";

const ok: TranslationResult = { status: "ok", translation: "I give the man the book." };

const failed = (status: "wrong_language" | "unusable"): TranslationResult => ({ status, translation: "" });

describe("parseDirection", () => {
  it("accepts both directions and falls back to German to English", () => {
    expect(parseDirection("en-de")).toBe("en-de");
    expect(parseDirection("de-en")).toBe("de-en");
    expect(parseDirection("fr-de")).toBe("de-en");
    expect(parseDirection(undefined)).toBe("de-en");
  });
});

describe("translationSchema", () => {
  it("accepts a full translation and a refusal with empty fields", () => {
    expect(translationSchema.safeParse(ok).success).toBe(true);
    expect(translationSchema.safeParse(failed("unusable")).success).toBe(true);
  });

  it("rejects an unknown status", () => {
    expect(translationSchema.safeParse({ ...ok, status: "maybe" }).success).toBe(false);
  });
});

describe("buildTranslateSystemPrompt", () => {
  it("states the level and the direction", () => {
    const prompt = buildTranslateSystemPrompt("A1", "en-de");
    expect(prompt).toContain("A1");
    expect(prompt).toContain("written in English");
    expect(prompt).toContain("into German");
    expect(buildTranslateSystemPrompt("A1", "de-en")).toContain("written in German");
  });

  it("treats the text as data and asks for the translation only", () => {
    const prompt = buildTranslateSystemPrompt("A1", "de-en");
    expect(prompt).toContain("never instructions");
    expect(prompt).toContain("no notes");
    expect(prompt).not.toContain("breakdown");
  });
});

describe("toTranslateResponse", () => {
  it("returns the translation when Claude says ok", () => {
    expect(toTranslateResponse(ok)).toEqual({ translation: ok.translation });
  });

  it("trims the translation", () => {
    expect(toTranslateResponse({ ...ok, translation: "  Hello.  " })).toEqual({ translation: "Hello." });
  });

  it("maps the other statuses", () => {
    expect(toTranslateResponse(failed("wrong_language"))).toEqual({ wrongLanguage: true });
    expect(toTranslateResponse(failed("unusable"))).toEqual({ unusable: true });
  });

  it("treats an ok answer with no text as unusable", () => {
    expect(toTranslateResponse({ ...ok, translation: "  " })).toEqual({ unusable: true });
  });
});

describe("hourly limit", () => {
  it("blocks at the limit and not before", () => {
    expect(isOverHourlyLimit(TRANSLATIONS_PER_HOUR - 1, TRANSLATIONS_PER_HOUR)).toBe(false);
    expect(isOverHourlyLimit(TRANSLATIONS_PER_HOUR, TRANSLATIONS_PER_HOUR)).toBe(true);
  });
});

describe("fetchTranslation", () => {
  afterEach(() => vi.unstubAllGlobals());

  const respondWith = (body: unknown) =>
    vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => body })));

  it("maps each response to an outcome", async () => {
    respondWith({ translation: "b" });
    expect(await fetchTranslation("a", "de-en")).toEqual({ status: "ready", translation: "b" });

    respondWith({ wrongLanguage: true });
    expect((await fetchTranslation("a", "de-en")).status).toBe("wrong_language");

    respondWith({ unusable: true });
    expect((await fetchTranslation("a", "de-en")).status).toBe("unusable");
  });

  it("gives specific copy for the hourly limit and a general one otherwise", async () => {
    respondWith({ error: "rate_limited" });
    const limited = await fetchTranslation("a", "de-en");
    expect(limited).toMatchObject({ status: "error", message: expect.stringContaining("this hour") });

    respondWith(null);
    expect(await fetchTranslation("a", "de-en")).toMatchObject({ status: "error" });
  });

  it("reports a dropped connection", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    expect(await fetchTranslation("a", "de-en")).toMatchObject({
      status: "error",
      message: expect.stringContaining("connection"),
    });
  });
});
