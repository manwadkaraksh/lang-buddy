import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { clipHash, speakerClipHash } from "@/lib/audio/clip-key";
import { ensureClip, type ClipStore } from "@/lib/audio/clips";
import { collectCourseClips } from "@/lib/audio/course-clips";
import { speakerOfLine } from "@/lib/audio/speaker";
import { buildSsml, escapeXml } from "@/lib/audio/ssml";
import { CAST_DELIVERY, CAST_VOICES, deliveryFor, FALLBACK_VOICE, SWISS_VOICES, voiceFor, WALK_ON_VOICES } from "@/lib/audio/voices";
import { CharId, Lesson } from "@/lib/content/schema";

const lessonFolder = join(process.cwd(), "content", "a1", "lessons");
const lessons = readdirSync(lessonFolder)
  .filter((name) => name.endsWith(".json"))
  .map((name) => Lesson.parse(JSON.parse(readFileSync(join(lessonFolder, name), "utf-8"))));

describe("voices", () => {
  it("gives every character in the cast one voice, and no two characters share one", () => {
    // Frau Kowalski shares Sophie's voice: Sophie is not in A2 (PRD 8.17).
    const people = CharId.options.filter((who) => who !== "extra" && who !== "kowalski");
    const voices = people.map((who) => voiceFor({ who }));
    expect(voices).not.toContain(FALLBACK_VOICE);
    expect(new Set(voices).size).toBe(people.length);
  });

  it("uses the same voice for a character whatever the lesson or line", () => {
    for (const who of ["maya", "jonas", "schulz", "ozturk", "lena", "sophie"]) {
      expect(voiceFor({ who, look: 2 })).toBe(CAST_VOICES[who]);
      expect(voiceFor({ who, locale: undefined })).toBe(CAST_VOICES[who]);
    }
  });

  it("gives a walk-on called Herr a man's face and one called Frau a woman's, so the voice fits the name", () => {
    const isWomanLook = (look: number | undefined) => look === 1 || look === 3;
    const mismatches: string[] = [];
    const walk = (value: unknown, lesson: string): void => {
      if (Array.isArray(value)) return value.forEach((item) => walk(item, lesson));
      if (!value || typeof value !== "object") return;
      const line = value as { who?: string; name?: string; look?: number };
      if (line.who === "extra" && line.name) {
        if (/^Herr\b/.test(line.name) && isWomanLook(line.look)) mismatches.push(`${lesson}: ${line.name}`);
        if (/^Frau\b/.test(line.name) && !isWomanLook(line.look)) mismatches.push(`${lesson}: ${line.name}`);
      }
      Object.values(value).forEach((item) => walk(item, lesson));
    };
    for (const level of ["a1", "a2"]) {
      const folder = join(process.cwd(), "content", level, "lessons");
      for (const name of readdirSync(folder).filter((file) => file.endsWith(".json"))) walk(JSON.parse(readFileSync(join(folder, name), "utf-8")), name);
    }
    expect(mismatches).toEqual([]);
  });

  it("keeps walk-ons on one voice per face, and uses the Swiss voice only for a de-CH line", () => {
    expect([0, 1, 2, 3].map((look) => voiceFor({ who: "extra", look }))).toEqual([...WALK_ON_VOICES]);
    expect(voiceFor({ who: "extra" })).toBe(WALK_ON_VOICES[0]);
    expect(voiceFor({ who: "extra", look: 1, locale: "de-CH" })).toBe(SWISS_VOICES.woman);
    expect(voiceFor({ who: "extra", look: 0, locale: "de-CH" })).toBe(SWISS_VOICES.man);
  });

  it("gives someone unknown the fallback voice instead of staying silent", () => {
    expect(voiceFor({ who: "waiter" })).toBe(FALLBACK_VOICE);
  });

  it("reads a Swiss line from its voice override", () => {
    expect(speakerOfLine({ who: "extra", look: 1, voice: "de-CH" }).locale).toBe("de-CH");
    expect(speakerOfLine({ who: "maya" }).locale).toBeUndefined();
  });
});

describe("delivery", () => {
  it("changes only Frau Schulz (Elke spoken slower and lower), Amma (slower, in a language she is learning) and Ute (calm, sixty)", () => {
    expect(Object.keys(CAST_DELIVERY)).toEqual(["schulz", "amma", "ute"]);
    expect(voiceFor({ who: "ute" })).toBe("de-CH-LeniNeural");
    expect(deliveryFor({ who: "schulz" })).toEqual({ rate: "-12%", pitch: "-8%" });
    expect(deliveryFor({ who: "maya" })).toBeUndefined();
    expect(voiceFor({ who: "schulz" })).toBe("de-DE-ElkeNeural");
  });

  it("tells a multilingual voice from another language that the text is German, and leaves German voices as they were", () => {
    expect(buildSsml("Hallo", "en-US-AvaMultilingualNeural")).toContain('<lang xml:lang="de-DE">Hallo</lang>');
    expect(buildSsml("Hallo", "de-DE-KatjaNeural")).not.toContain("<lang");
  });

  it("puts the delivery in the SSML and in the cache key, and leaves other clips' keys as they were", () => {
    expect(buildSsml("Hallo", "de-DE-ElkeNeural", { rate: "-12%", pitch: "-8%" })).toContain('<prosody rate="-12%" pitch="-8%">Hallo</prosody>');
    expect(buildSsml("Hallo", "de-DE-ElkeNeural")).not.toContain("prosody");
    expect(speakerClipHash({ who: "schulz" }, "Hallo")).not.toBe(clipHash("de-DE-ElkeNeural", "Hallo"));
    expect(speakerClipHash({ who: "maya" }, "Hallo")).toBe(clipHash("de-DE-LouisaNeural", "Hallo"));
  });
});

describe("ssml", () => {
  it("escapes text so a sentence can never add tags", () => {
    expect(escapeXml(`<break/> & "x" 'y'`)).toBe("&lt;break/&gt; &amp; &quot;x&quot; &apos;y&apos;");
    const ssml = buildSsml("Brot & <Butter>", "de-DE-KatjaNeural");
    expect(ssml).toContain("Brot &amp; &lt;Butter&gt;");
    expect(ssml).toContain('xml:lang="de-DE"');
    expect(buildSsml("Hallo", "de-CH-LeniNeural")).toContain('xml:lang="de-CH"');
  });
});

describe("clip key", () => {
  it("is stable, ignores extra spaces, and differs by voice", () => {
    expect(clipHash("de-DE-KatjaNeural", "Guten  Morgen ")).toBe(clipHash("de-DE-KatjaNeural", "Guten Morgen"));
    expect(clipHash("de-DE-KatjaNeural", "Guten Morgen")).not.toBe(clipHash("de-DE-LouisaNeural", "Guten Morgen"));
    expect(clipHash("de-DE-KatjaNeural", "Guten Morgen")).toMatch(/^[0-9a-f]{64}$/);
  });
});

function fakeStore(): ClipStore & { saved: string[] } {
  const saved: string[] = [];
  return {
    saved,
    has: async (hash) => saved.includes(hash),
    save: async ({ hash }) => {
      saved.push(hash);
    },
  };
}

describe("ensureClip", () => {
  it("calls Azure once when the same sentence is played twice", async () => {
    const store = fakeStore();
    const azure = vi.fn(async () => new Uint8Array([1, 2, 3]));
    const beforeCreate = vi.fn(async () => undefined);
    const first = await ensureClip("Guten Morgen", { who: "maya" }, store, azure, beforeCreate);
    const second = await ensureClip("Guten Morgen", { who: "maya" }, store, azure, beforeCreate);
    expect(azure).toHaveBeenCalledTimes(1);
    expect(beforeCreate).toHaveBeenCalledTimes(1);
    expect([first.created, second.created]).toEqual([true, false]);
    expect(second.hash).toBe(first.hash);
    expect(first.characters).toBe("Guten Morgen".length);
  });

  it("makes a second clip when another character says the same words", async () => {
    const store = fakeStore();
    const azure = vi.fn(async () => new Uint8Array([1]));
    await ensureClip("Hallo!", { who: "maya" }, store, azure);
    await ensureClip("Hallo!", { who: "jonas" }, store, azure);
    expect(azure).toHaveBeenCalledTimes(2);
    expect(azure.mock.calls.map((call) => (call as unknown as string[])[1])).toEqual([CAST_VOICES.maya, CAST_VOICES.jonas]);
  });

  it("stops before Azure when the hourly limit says no, and stores nothing when Azure fails", async () => {
    const store = fakeStore();
    const azure = vi.fn(async () => new Uint8Array([1]));
    await expect(
      ensureClip("Hallo", { who: "maya" }, store, azure, async () => {
        throw new Error("limit");
      }),
    ).rejects.toThrow("limit");
    expect(azure).not.toHaveBeenCalled();
    await expect(ensureClip("Hallo", { who: "maya" }, store, async () => Promise.reject(new Error("down")))).rejects.toThrow("down");
    expect(store.saved).toEqual([]);
  });
});

describe("the course", () => {
  const notes = readdirSync(join(process.cwd(), "content", "notes"))
    .filter((name) => name.endsWith(".json"))
    .map((name) => (JSON.parse(readFileSync(join(process.cwd(), "content", "notes", name), "utf-8")).examples ?? []).map((e: { german: string }) => e.german));
  const clips = collectCourseClips(lessons, notes);

  it("lists each sound once and every clip is short enough to play", () => {
    expect(clips.length).toBeGreaterThan(2000);
    const keys = clips.map((clip) => speakerClipHash(clip.speaker, clip.text));
    expect(new Set(keys).size).toBe(clips.length);
    expect(Math.max(...clips.map((clip) => clip.text.length))).toBeLessThanOrEqual(300);
  });

  it("never sends a cast member to the fallback voice", () => {
    const cast = clips.filter((clip) => clip.speaker.who !== "extra");
    expect(cast.every((clip) => voiceFor(clip.speaker) !== FALLBACK_VOICE)).toBe(true);
  });
});
