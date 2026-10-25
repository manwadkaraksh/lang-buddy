import { MAX_RECORDING_SECONDS, SAMPLE_RATE } from "@/lib/speech/config";
import { encodeWav } from "@/lib/speech/wav";

// Browser only: records the microphone and turns the result into the 16 kHz mono WAV file the server forwards to Azure.

export function canRecord(): boolean {
  return typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
}

export type Recording = {
  /** Stops and returns what was recorded. */
  stop: () => Promise<Blob>;
  /** Stops and throws everything away. */
  cancel: () => void;
};

/** Asks for the microphone (the browser shows its own permission prompt the first time) and starts recording. */
export async function startRecording(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  const release = () => stream.getTracks().forEach((track) => track.stop());
  recorder.start();
  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          release();
          resolve(new Blob(chunks, { type: recorder.mimeType }));
        };
        if (recorder.state !== "inactive") recorder.stop();
        else {
          release();
          resolve(new Blob(chunks, { type: recorder.mimeType }));
        }
      }),
    cancel: () => {
      recorder.onstop = null;
      if (recorder.state !== "inactive") recorder.stop();
      release();
    },
  };
}

/** Decodes the recording, mixes it down to mono, resamples to 16 kHz and wraps it as WAV. Cuts it at the longest allowed length. */
export async function recordingToWav(blob: Blob): Promise<Uint8Array> {
  const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const context = new AudioContextClass();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const length = Math.min(Math.ceil(decoded.duration * SAMPLE_RATE), MAX_RECORDING_SECONDS * SAMPLE_RATE);
    const offline = new OfflineAudioContext(1, Math.max(length, 1), SAMPLE_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    return encodeWav(rendered.getChannelData(0));
  } finally {
    void context.close();
  }
}
