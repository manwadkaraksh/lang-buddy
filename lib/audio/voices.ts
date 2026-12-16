// One voice per character, in one place, so a character sounds the same in every lesson and screen (PRD 8.10).
// The voice is chosen from who is speaking, never from the lesson. Picks are by gender; check them by ear in
// Azure's Voice Gallery and change a single line here if one sounds wrong. Changing a voice makes new clips on
// the next `npm run audio:build`; the old ones stay in storage, unused.

export type Speaker = {
  /** The id from the lesson data: maya, jonas, schulz, ozturk, lena, sophie, extra or narrator. */
  who: string;
  /** Which of the four generic walk-on faces (0 to 3); walk-ons sound the same for the same face. */
  look?: number;
  /** One-off accent for a single line, such as the Swiss "Grüezi mitenand!". */
  locale?: "de-CH";
};

export const NARRATOR_VOICE = "de-DE-KatjaNeural";

export const CAST_VOICES: Record<string, string> = {
  narrator: NARRATOR_VOICE,
  maya: "de-DE-LouisaNeural",
  jonas: "de-DE-KillianNeural",
  schulz: "de-DE-ElkeNeural",
  ozturk: "de-DE-ConradNeural",
  lena: "de-DE-AmalaNeural",
  sophie: "de-DE-SeraphinaMultilingualNeural",
  // The A2 Module 1 cast (PRD 8.17). Native German voices, so the course always models correct pronunciation; Amma, who is
  // only learning German, has a multilingual voice that speaks it with a light foreign accent. Approved by ear (2026-12-16).
  // Priya stays native German: no Indian Azure voice supports German, so an accent would mispronounce words (PRD 8.17).
  priya: "de-DE-KlarissaNeural",
  brandt: "de-DE-KlausNeural",
  carlos: "de-DE-KasperNeural",
  aylin: "de-AT-IngridNeural",
  amma: "en-US-AvaMultilingualNeural",
  stefan: "de-DE-RalfNeural",
  // Module 2 (approved by ear 2026-12-16). Sophie's A1 voice: Sophie is not in A2, and A2 can be started without A1.
  kowalski: "de-DE-SeraphinaMultilingualNeural",
  // Module 3. Ute is from Swabia in the south-west and says Grüß Gott and ned. Every de-DE woman's voice is taken, so she
  // has the Swiss Standard German voice: native, correct German with a southern sound (chosen 2026-12-16, to confirm by ear).
  ute: "de-CH-LeniNeural",
};

/** Walk-ons by face. Faces 1 and 3 are drawn as women, 0 and 2 as men (see EXTRA_LOOKS). */
export const WALK_ON_VOICES = ["de-DE-BerndNeural", "de-DE-TanjaNeural", "de-DE-ChristophNeural", "de-DE-MajaNeural"] as const;

/** The Swiss German voice for a walk-on line marked de-CH, by the gender of the face. */
export const SWISS_VOICES = { man: "de-CH-JanNeural", woman: "de-CH-LeniNeural" } as const;

/**
 * How a character is delivered on top of the voice. Azure has no elderly German voice, so Frau Schulz (a retired
 * neighbour) is Elke spoken a little slower and lower. Only characters listed here are changed.
 */
export type Delivery = { rate: string; pitch: string };
export const CAST_DELIVERY: Record<string, Delivery> = {
  schulz: { rate: "-12%", pitch: "-8%" },
  amma: { rate: "-10%", pitch: "-4%" }, // a mother in her fifties, speaking slowly in a language she is still learning
  ute: { rate: "-5%", pitch: "-3%" }, // sixty, calm and unhurried
};

/** Anyone not listed gets this voice, so a new character is never silent. */
export const FALLBACK_VOICE = "de-DE-BerndNeural";

export function deliveryFor(speaker: Speaker): Delivery | undefined {
  return CAST_DELIVERY[speaker.who];
}

const isWomanLook = (look: number) => look === 1 || look === 3;

export function voiceFor(speaker: Speaker): string {
  if (speaker.who === "extra") {
    const look = speaker.look ?? 0;
    if (speaker.locale === "de-CH") return isWomanLook(look) ? SWISS_VOICES.woman : SWISS_VOICES.man;
    return WALK_ON_VOICES[look] ?? FALLBACK_VOICE;
  }
  return CAST_VOICES[speaker.who] ?? FALLBACK_VOICE;
}
