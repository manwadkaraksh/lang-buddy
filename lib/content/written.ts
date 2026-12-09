import { speakerOfLine } from "@/lib/audio/speaker";
import type { Speaker } from "@/lib/audio/voices";
import type { Written } from "./schema";

/** One piece of a written text that can be read aloud, in reading order, with the voice that reads it. */
export type VoicedPart = { id: string; text: string; speaker: Speaker };

type Choice = Extract<Written, { format: "form" }>["choices"][number];

/** A form row read aloud: "Nachname: Brooks." */
export const fieldText = (label: string, value: string) => `${label}: ${value}.`;

/** A form choice read aloud with the box that is ticked: "Familienstand: ledig." */
export const choiceText = (choice: Choice) => fieldText(choice.label, choice.options[choice.chosen] ?? "");

/**
 * The German of a written text in the order it is read, each part with its speaker: the writer for emails, letters, notes and
 * forms, the narrator for printed cards and displays, and each sender in a chat. Used for Play, the course audio list and tests.
 */
export function voicedParts(written: Written): VoicedPart[] {
  switch (written.format) {
    case "email":
    case "letter": {
      const speaker = { who: written.who };
      const subject = written.format === "email" ? [{ id: `${written.greeting.id}.subject`, text: fieldText("Betreff", written.subject), speaker }] : [];
      return [...subject, ...[written.greeting, ...written.body, written.closing].map((part) => ({ id: part.id, text: part.de, speaker }))];
    }
    case "note":
    case "card": {
      const speaker = { who: written.format === "card" ? "narrator" : written.who };
      const parts = [written.greeting, ...written.body, written.closing].filter((part) => part !== undefined);
      return parts.map((part) => ({ id: part.id, text: part.de, speaker }));
    }
    case "form": {
      const speaker = { who: written.who };
      return [
        ...written.fields.map((field) => ({ id: field.id, text: fieldText(field.label, field.value), speaker })),
        ...written.choices.map((choice) => ({ id: choice.id, text: choiceText(choice), speaker })),
      ];
    }
    case "screen":
      return written.lines.map((line) => ({ id: line.id, text: line.de, speaker: { who: "narrator" } }));
    case "chat":
      return written.messages.filter((message) => !message.mistake).map((message) => ({ id: message.id, text: message.de, speaker: speakerOfLine(message) }));
  }
}

/** The people a written text brings on stage: the writer (not the narrator) or, in a chat, each sender. */
export function writtenSpeakers(written: Written): { who: string; name?: string; look?: number }[] {
  if (written.format === "chat") return written.messages.map((message) => ({ who: message.who, name: message.name, look: message.look }));
  if (written.format === "screen" || written.format === "card") return [];
  return written.who === "narrator" ? [] : [{ who: written.who }];
}

/** How a written text is named for screen readers and in the scene: "E-Mail from Maya to Lena". English, like other labels. */
export function writtenLabel(written: Written, nameOf: (who: string) => string): string {
  switch (written.format) {
    case "email":
      return `Email from ${written.from} to ${written.to}`;
    case "letter":
      return `Letter from ${written.signature}`;
    case "note":
      return written.who === "narrator" ? "Note" : `Note from ${nameOf(written.who)}`;
    case "card":
      return `Card: ${written.heading}`;
    case "form":
      return `Form: ${written.heading}`;
    case "screen":
      return "Display";
    case "chat":
      return "Text messages";
  }
}
