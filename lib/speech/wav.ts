import { SAMPLE_RATE } from "@/lib/speech/config";

// The browser records, turns the sound into 16 kHz mono 16-bit samples and wraps them as a WAV file; the server reads the header
// back before forwarding the file, so it knows the length without trusting the browser.

const HEADER_BYTES = 44;

function writeText(view: DataView, offset: number, text: string) {
  for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
}

/** Wraps samples in the range -1 to 1 as a 16-bit mono PCM WAV file. */
export function encodeWav(samples: Float32Array, sampleRate = SAMPLE_RATE): Uint8Array {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(HEADER_BYTES + dataBytes);
  const view = new DataView(buffer);
  writeText(view, 0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeText(view, 8, "WAVE");
  writeText(view, 12, "fmt ");
  view.setUint32(16, 16, true); // size of this block
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // bytes per second
  view.setUint16(32, 2, true); // bytes per sample frame
  view.setUint16(34, 16, true); // bits per sample
  writeText(view, 36, "data");
  view.setUint32(40, dataBytes, true);
  for (let i = 0; i < samples.length; i += 1) {
    const clipped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(HEADER_BYTES + i * 2, clipped < 0 ? clipped * 0x8000 : clipped * 0x7fff, true);
  }
  return new Uint8Array(buffer);
}

export type WavInfo = { seconds: number };

/** Reads a WAV header. Returns null unless it is 16 kHz, 16-bit, mono PCM with a data block that fits in the file. */
export function readWavInfo(bytes: Uint8Array): WavInfo | null {
  if (bytes.length < HEADER_BYTES) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (offset: number, length: number) => String.fromCharCode(...bytes.slice(offset, offset + length));
  if (text(0, 4) !== "RIFF" || text(8, 4) !== "WAVE" || text(12, 4) !== "fmt ") return null;
  const isExpectedFormat =
    view.getUint16(20, true) === 1 && view.getUint16(22, true) === 1 && view.getUint32(24, true) === SAMPLE_RATE && view.getUint16(34, true) === 16;
  if (!isExpectedFormat || text(36, 4) !== "data") return null;
  const dataBytes = view.getUint32(40, true);
  if (dataBytes === 0 || HEADER_BYTES + dataBytes > bytes.length) return null;
  return { seconds: dataBytes / (SAMPLE_RATE * 2) };
}
