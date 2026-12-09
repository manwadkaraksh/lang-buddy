import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import castJson from "@/content/a1/cast.json";
import a101 from "@/content/a1/lessons/a1-01.json";
import { Avatar, MAX_AVATAR_SIZE, MIN_AVATAR_SIZE } from "@/components/learn/Avatar";
import { AVATAR_WHO, MOODS, isAvatarWho } from "@/components/learn/avatar/avatar-types";
import { Backdrop } from "@/components/learn/Backdrop";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { BUILT_SCENES, SCENE_COMPONENTS, SCENE_LABELS, SCENE_SETTING } from "@/components/learn/scenes/scene-registry";
import { Cast } from "@/lib/content/course-schema";
import { Lesson, Scene, TimeOfDay } from "@/lib/content/schema";

const lesson = Lesson.parse(a101);
const cast = Cast.parse(castJson);

describe("Avatar", () => {
  it.each(AVATAR_WHO.flatMap((who) => MOODS.map((mood) => [who, mood] as const)))("renders %s, %s with a label", (who, mood) => {
    const html = renderToStaticMarkup(createElement(Avatar, { who, mood }));
    expect(html).toContain('role="img"');
    expect(html).toContain(`, ${mood}"`);
  });

  it("names Frau Schulz and Herr Öztürk in full", () => {
    expect(renderToStaticMarkup(createElement(Avatar, { who: "schulz", mood: "happy" }))).toContain("Frau Schulz, happy");
    expect(renderToStaticMarkup(createElement(Avatar, { who: "ozturk" }))).toContain("Herr Öztürk, neutral");
  });

  it("clamps the size to 24 to 400 px", () => {
    expect(renderToStaticMarkup(createElement(Avatar, { who: "maya", size: 5 }))).toContain(`width="${MIN_AVATAR_SIZE}"`);
    expect(renderToStaticMarkup(createElement(Avatar, { who: "maya", size: 900 }))).toContain(`width="${MAX_AVATAR_SIZE}"`);
  });

  it("can be hidden from screen readers when the name is printed beside it", () => {
    const html = renderToStaticMarkup(createElement(Avatar, { who: "lena", decorative: true }));
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("role=");
  });

  it("only animates when motion is on, and only reacts when the mood is not neutral", () => {
    expect(renderToStaticMarkup(createElement(Avatar, { who: "jonas", mood: "happy" }))).toContain("lb-react-happy");
    expect(renderToStaticMarkup(createElement(Avatar, { who: "jonas", mood: "neutral" }))).not.toContain("lb-react");
    const still = renderToStaticMarkup(createElement(Avatar, { who: "jonas", mood: "happy", motion: false }));
    expect(still).not.toContain("lb-avatar");
    expect(still).not.toContain("lb-react");
  });

  it("gives the narrator no avatar", () => {
    expect(isAvatarWho("narrator")).toBe(false);
    expect(isAvatarWho("maya")).toBe(true);
  });
});

describe("Backdrop", () => {
  it("has a component for every scene in the schema", () => {
    expect(Object.keys(SCENE_COMPONENTS).sort()).toEqual([...Scene.options].sort());
  });

  it("writes every scene name the way people spell it", () => {
    expect(Object.keys(SCENE_LABELS).sort()).toEqual([...Scene.options].sort());
    expect(SCENE_LABELS.spaeti).toBe("Späti");
  });

  it("says whether every scene is indoors or outdoors", () => {
    expect(Object.keys(SCENE_SETTING).sort()).toEqual([...Scene.options].sort());
    expect(SCENE_SETTING.bedroom).toBe("indoor");
    expect(SCENE_SETTING.supermarket).toBe("indoor");
    expect(SCENE_SETTING.street).toBe("outdoor");
    expect(SCENE_SETTING.park).toBe("outdoor");
  });

  it("has artwork for every scene", () => {
    expect(BUILT_SCENES).toEqual(["kitchen", "stairwell", "office", "spaeti", "park", "waiting-room", "cafe", "street", "bakery", "gasthaus", "flea-market", "ubahn", "bedroom", "supermarket", "department-store", "taxi", "pharmacy", "gym", "post-office", "station", "classroom", "living-room", "christmas-market", "hairdresser", "amt", "seaside", "hospital"]);
  });

  it.each(Scene.options.flatMap((scene) => TimeOfDay.options.map((time) => [scene, time] as const)))("renders %s at %s", (scene, time) => {
    const html = renderToStaticMarkup(createElement(Backdrop, { scene, time }));
    expect(html).toContain(`data-scene="${scene}"`);
    expect(html).toContain(`data-time="${time}"`);
    expect(html).toContain('aria-hidden="true"');
  });
});

describe("the dialogue", () => {
  const sceneIndex = lesson.steps.findIndex((s) => s.type === "dialogue");
  const render = () => renderToStaticMarkup(createElement(LessonPlayer, { lesson, cast, initialStep: sceneIndex }));

  it("shows the first moment's backdrop and its speakers with their moods", () => {
    const html = render();
    expect(html).toContain('data-scene="kitchen"');
    expect(html).toContain('data-time="morning"');
    expect(html).toContain("Jonas, happy");
    expect(html).toContain("Maya, happy");
  });

  it("shows the five people Lesson 1 introduces as avatars on the first step, and not Sophie", () => {
    const html = renderToStaticMarkup(createElement(LessonPlayer, { lesson, cast, initialStep: 0 }));
    for (const character of cast.characters.filter((c) => c.introducedIn === "a1-01")) expect(html).toContain(character.name);
    expect(html).not.toContain("Sophie");
    expect(html).toContain("lb-avatar");
  });
});
