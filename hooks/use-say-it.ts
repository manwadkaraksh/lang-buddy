"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { stopSpeaking } from "@/hooks/use-speak";
import { MAX_RECORDING_SECONDS } from "@/lib/speech/config";
import { canRecord, recordingToWav, startRecording, type Recording } from "@/lib/speech/record";
import type { SpeechResult } from "@/lib/speech/result";

export type SayItPhase = "idle" | "recording" | "checking" | "done" | "error";

export type SayIt = {
  phase: SayItPhase;
  /** Seconds recorded so far, while recording. */
  seconds: number;
  result: SpeechResult | null;
  message: string;
  /** False when this browser cannot record (the button is then left out). */
  canRecord: boolean;
  start: () => void;
  stop: () => void;
  close: () => void;
};

const MESSAGES: Record<string, string> = {
  blocked: "The microphone is blocked. Allow it in your browser's address bar and try again, or skip this: nothing else depends on it.",
  no_microphone: "No microphone was found. You can skip this: nothing else depends on it.",
  no_speech: "I couldn't hear anything. Check your microphone and try again, a little closer and louder.",
  too_many: "That is a lot of tries this hour. Take a short break and come back in a little while.",
  resting: "Speaking practice is resting until next month. Everything else keeps working.",
  invalid: "That recording could not be checked. Please try again.",
  unavailable: "Speaking practice isn't available right now. Try again in a moment, or skip it.",
};

function messageFor(error: unknown): string {
  if (error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "SecurityError")) return MESSAGES.blocked;
  if (error instanceof DOMException && (error.name === "NotFoundError" || error.name === "OverconstrainedError")) return MESSAGES.no_microphone;
  return MESSAGES[error instanceof Error ? error.message : ""] ?? MESSAGES.unavailable;
}

/**
 * One "Say it" for one sentence: ask for the microphone, record up to 15 seconds, send the recording to /api/speech/assess and
 * hold the result. Only one recording at a time; starting one also stops any audio that is playing, so the microphone never
 * hears the speaker. The recording itself is never kept.
 */
export function useSayIt(text: string, lessonId?: string): SayIt {
  const [phase, setPhase] = useState<SayItPhase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState<SpeechResult | null>(null);
  const [message, setMessage] = useState("");
  const [isSupported, setIsSupported] = useState(false);
  const recording = useRef<Recording | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Read after mount: the server cannot know what the browser can do.
  useEffect(() => {
    const id = setTimeout(() => setIsSupported(canRecord()), 0);
    return () => clearTimeout(id);
  }, []);

  const clearTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  // Leaving the screen ends a recording and lets go of the microphone.
  useEffect(
    () => () => {
      clearTimer();
      recording.current?.cancel();
    },
    [],
  );

  const stop = useCallback(async () => {
    const active = recording.current;
    if (!active) return;
    recording.current = null;
    clearTimer();
    setPhase("checking");
    try {
      const wav = await recordingToWav(await active.stop());
      const form = new FormData();
      form.append("audio", new Blob([wav as BlobPart], { type: "audio/wav" }), "say-it.wav");
      form.append("text", text);
      if (lessonId) form.append("lessonId", lessonId);
      const response = await fetch("/api/speech/assess", { method: "POST", body: form });
      const body = (await response.json().catch(() => null)) as { result?: SpeechResult; error?: string } | null;
      if (!response.ok || !body?.result) throw new Error(body?.error ?? "unavailable");
      setResult(body.result);
      setPhase("done");
    } catch (error) {
      setMessage(messageFor(error));
      setPhase("error");
    }
  }, [text, lessonId]);

  const start = useCallback(async () => {
    stopSpeaking();
    setResult(null);
    setSeconds(0);
    try {
      recording.current = await startRecording();
      setPhase("recording");
      const startedAt = Date.now();
      timer.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setSeconds(elapsed);
        if (elapsed >= MAX_RECORDING_SECONDS) void stop();
      }, 250);
    } catch (error) {
      setMessage(messageFor(error));
      setPhase("error");
    }
  }, [stop]);

  const close = useCallback(() => {
    clearTimer();
    recording.current?.cancel();
    recording.current = null;
    setPhase("idle");
    setResult(null);
  }, []);

  return { phase, seconds, result, message, canRecord: isSupported, start: () => void start(), stop: () => void stop(), close };
}
