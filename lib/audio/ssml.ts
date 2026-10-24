const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

/** Text goes into XML, so characters like < and & are escaped: a sentence can never add tags of its own. */
export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

/** "de-CH-LeniNeural" gives "de-CH", "de-DE-KatjaNeural" gives "de-DE". */
export function localeOfVoice(voice: string): string {
  return voice.split("-").slice(0, 2).join("-");
}

export function buildSsml(text: string, voice: string, delivery?: { rate: string; pitch: string }): string {
  const spoken = escapeXml(text);
  const body = delivery ? `<prosody rate="${delivery.rate}" pitch="${delivery.pitch}">${spoken}</prosody>` : spoken;
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${localeOfVoice(voice)}"><voice name="${voice}">${body}</voice></speak>`;
}
