"use client";

import { useSyncExternalStore } from "react";
import { toast } from "sonner";

/** Who says the text. The browser never names a voice: the server picks it from this (lib/audio/voices.ts). */
export type SpeakRequest = { text: string; who?: string; look?: number; locale?: "de-CH" };
export type SpeakStatus = "idle" | "loading" | "playing";

// One clip plays at a time for the whole app, so this is a small shared store rather than state in each button.
// Links to clips are kept for a while (they last an hour), so playing the same sentence again does not ask again.
const URL_KEPT_MS = 50 * 60 * 1000;
const links = new Map<string, { url: string; until: number }>();
const listeners = new Set<() => void>();

let activeKey: string | null = null;
let activeStatus: SpeakStatus = "idle";
let audio: HTMLAudioElement | null = null;
/** Bumped on every start and stop, so an answer that arrives after the learner moved on is ignored. */
let turn = 0;
/** Bumped when the learner stops or starts something, so a scene that is playing line by line knows to give up. */
let queueToken = 0;
let inScene = false;

const keyOf = (request: SpeakRequest) => JSON.stringify([request.who ?? "narrator", request.look ?? null, request.locale ?? null, request.text]);

function publish(key: string | null, status: SpeakStatus) {
  activeKey = key;
  activeStatus = status;
  listeners.forEach((listener) => listener());
}

/** Cuts off the current clip without ending a scene (the scene starts the next line itself). */
function halt() {
  turn += 1;
  audio?.pause();
  audio = null;
  publish(null, "idle");
}

async function linkFor(request: SpeakRequest, key: string): Promise<string> {
  const kept = links.get(key);
  if (kept && kept.until > Date.now()) return kept.url;
  const response = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: request.text, who: request.who ?? "narrator", look: request.look, locale: request.locale }),
  });
  if (response.status === 429) throw new Error("rate_limited");
  if (response.status === 503 && ((await response.clone().json().catch(() => null)) as { error?: string } | null)?.error === "resting") throw new Error("resting");
  if (!response.ok) throw new Error("unavailable");
  const { url } = (await response.json()) as { url: string };
  links.set(key, { url, until: Date.now() + URL_KEPT_MS });
  return url;
}

function sayProblem(error: unknown) {
  const kind = error instanceof Error ? error.message : "";
  toast(
    kind === "rate_limited"
      ? "You've heard a lot of new sentences this hour. Try again in a little while."
      : kind === "resting"
        ? "New audio is resting until next month. The lesson audio still plays."
        : "Audio isn't available right now.",
  );
}

/** Plays one clip. Resolves true when it played to the end, false if it was stopped or failed. */
async function play(request: SpeakRequest): Promise<boolean> {
  const key = keyOf(request);
  halt();
  const myTurn = turn;
  publish(key, "loading");
  try {
    const url = await linkFor(request, key);
    if (myTurn !== turn) return false;
    const element = new Audio(url);
    audio = element;
    await new Promise<void>((resolve, reject) => {
      element.onended = () => resolve();
      element.onerror = () => reject(new Error("unavailable"));
      element.play().then(() => {
        if (myTurn === turn) publish(key, "playing");
      }, reject);
    });
    return myTurn === turn;
  } catch (error) {
    if (myTurn === turn) sayProblem(error);
    return false;
  } finally {
    // In a scene the next line starts straight away, so the button only goes quiet when nothing follows.
    if (myTurn === turn) {
      audio = null;
      publish(null, "idle");
    }
  }
}

/** Plays a clip; pressing the button of the clip that is already going stops it. */
export async function speak(request: SpeakRequest): Promise<void> {
  const wasThis = activeKey === keyOf(request) && activeStatus !== "idle";
  stopSpeaking();
  if (!wasThis) await play(request);
}

/** Plays several lines one after another (a whole scene). Stops at once if the learner stops or starts something else. */
export async function speakAll(requests: SpeakRequest[]): Promise<void> {
  stopSpeaking();
  const mine = queueToken;
  inScene = true;
  listeners.forEach((listener) => listener());
  for (const request of requests) {
    if (queueToken !== mine) return;
    if (!(await play(request))) break;
  }
  if (queueToken === mine) {
    inScene = false;
    listeners.forEach((listener) => listener());
  }
}

/** Stops whatever is playing, including a scene. */
export function stopSpeaking() {
  queueToken += 1;
  inScene = false;
  halt();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The status of one request: "playing" only for the button whose clip is going. */
export function useSpeak(request: SpeakRequest): { status: SpeakStatus; toggle: () => void } {
  const key = keyOf(request);
  const status = useSyncExternalStore(
    subscribe,
    () => (activeKey === key ? activeStatus : "idle"),
    () => "idle" as SpeakStatus,
  );
  return { status, toggle: () => void speak(request) };
}

/** True while a whole scene is playing, for the "Play the scene" button. */
export function useSceneSpeaking(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => inScene,
    () => false,
  );
}
