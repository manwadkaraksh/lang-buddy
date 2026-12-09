"use client";

import type { ReactNode } from "react";
import { Mail, MessageSquare, Monitor, Square, SquareCheck, Volume2 } from "lucide-react";
import { German } from "@/components/learn/German";
import { LABEL } from "@/components/learn/styles";
import { Button } from "@/components/ui/button";
import { speakAll, stopSpeaking, useSceneSpeaking } from "@/hooks/use-speak";
import type { Written } from "@/lib/content/schema";
import { voicedParts, writtenLabel } from "@/lib/content/written";
import { cn } from "@/lib/utils";

type Part = { id: string; de: string; en?: string };
type Props = {
  written: Written;
  showEnglish: boolean;
  /** A speaker's printed name ("Maya", "Frau Schulz"), for the chat and labels. */
  nameOf: (who: string, name?: string) => string;
  /** The story's lead, whose chat messages sit on the right like your own. */
  lead?: string;
  /** Adds a Listen button that reads the whole text (scenes have "Play the scene" instead). */
  canListen?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

const PAPER = "rounded-lg border border-line bg-surface p-5 sm:p-6";

/** The format, named in German as on the real thing. */
const FORMAT_LABEL: Record<Written["format"], string> = {
  email: "E-Mail",
  letter: "Brief",
  note: "Zettel",
  card: "Karte",
  form: "Formular",
  screen: "Anzeige",
  chat: "Nachrichten",
};

function English({ show, children }: { show: boolean; children?: string }) {
  return show && children ? <span className="mt-0.5 block text-sm text-ink-2">{children}</span> : null;
}

function Paragraph({ part, showEnglish, className }: { part: Part; showEnglish: boolean; className?: string }) {
  return (
    <p className={className}>
      <German tappable>{part.de}</German>
      <English show={showEnglish}>{part.en}</English>
    </p>
  );
}

/** Greeting, paragraphs, closing and name: the body every email, letter and note shares. */
function LetterBody({ greeting, body, closing, signature, showEnglish }: { greeting?: Part; body: Part[]; closing?: Part; signature?: string; showEnglish: boolean }) {
  return (
    <div className="space-y-3">
      {greeting && <Paragraph part={greeting} showEnglish={showEnglish} />}
      {body.map((part) => (
        <Paragraph key={part.id} part={part} showEnglish={showEnglish} />
      ))}
      {(closing || signature) && (
        <div className="pt-1">
          {closing && <Paragraph part={closing} showEnglish={showEnglish} />}
          {signature && (
            <p className="font-semibold" lang="de">
              {signature}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function FormatLabel({ format, icon }: { format: Written["format"]; icon?: ReactNode }) {
  return (
    <p className={`${LABEL} flex items-center gap-1.5`} lang="de">
      {icon}
      {FORMAT_LABEL[format]}
    </p>
  );
}

/** A form as printed, with the answers filled in on their lines, ticked boxes for choices, and the date and signature. */
function FormView({ form, showEnglish }: { form: Extract<Written, { format: "form" }>; showEnglish: boolean }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1 border-b-2 border-ink pb-3">
        {form.issuer && (
          <p className="text-sm font-semibold text-ink-2" lang="de">
            {form.issuer}
          </p>
        )}
        <p className="text-title" lang="de">
          {form.heading}
        </p>
        <English show={showEnglish}>{form.headingEn}</English>
      </div>
      <dl className="space-y-3">
        {form.fields.map((field) => (
          <div key={field.id} className="grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:items-end">
            <dt className="text-sm text-ink-2">
              <German tappable>{field.label}</German>
              <English show={showEnglish}>{field.en}</English>
            </dt>
            <dd className="min-h-8 border-b border-input pb-0.5 font-semibold break-words" lang="de">
              {field.value}
            </dd>
          </div>
        ))}
        {form.choices.map((choice) => (
          <div key={choice.id} className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:items-center">
            <dt className="text-sm text-ink-2">
              <German tappable>{choice.label}</German>
              <English show={showEnglish}>{choice.en}</English>
            </dt>
            <dd>
              <ul className="flex flex-wrap gap-x-5 gap-y-1" lang="de">
                {choice.options.map((option, index) => {
                  const isTicked = index === choice.chosen;
                  return (
                    <li key={option} className={cn("flex items-center gap-1.5", isTicked && "font-semibold")}>
                      {isTicked ? <SquareCheck size={18} aria-hidden /> : <Square size={18} aria-hidden className="text-ink-2" />}
                      {option}
                      {isTicked && <span className="sr-only">(ticked)</span>}
                    </li>
                  );
                })}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
      {(form.date || form.signature) && (
        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
          <div>
            <p className="min-h-8 border-b border-input pb-0.5 font-semibold" lang="de">
              {[form.place, form.date].filter(Boolean).join(", ")}
            </p>
            <p className="text-xs text-ink-2" lang="de">
              Ort, Datum
            </p>
          </div>
          <div>
            <p className="min-h-8 border-b border-input pb-0.5 font-semibold italic" lang="de">
              {form.signature}
            </p>
            <p className="text-xs text-ink-2" lang="de">
              Unterschrift
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Writing shown in its real shape, never as speech: an email with Von, An and Betreff; a letter with place and date; a note or a
 * printed card; a form with its answers on the lines and ticked boxes; a display; text messages on a phone. German stays
 * tappable, English shows under each part when "Show English" is on. Used in scenes, reading exercises and model answers.
 */
export function WrittenText({ written, showEnglish, nameOf, lead, canListen = false, className, style }: Props) {
  const isSpeaking = useSceneSpeaking();
  const label = writtenLabel(written, (who) => nameOf(who));
  const listen = canListen && (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="min-h-11 shrink-0"
      onClick={() => (isSpeaking ? stopSpeaking() : void speakAll(voicedParts(written).map((part) => ({ text: part.text, ...part.speaker }))))}
    >
      {isSpeaking ? <Square aria-hidden className="fill-current" /> : <Volume2 aria-hidden />}
      {isSpeaking ? "Stop" : "Listen"}
    </Button>
  );
  const top = (icon?: ReactNode) => (
    <div className="mb-4 flex items-center justify-between gap-3">
      <FormatLabel format={written.format} icon={icon} />
      {listen}
    </div>
  );

  switch (written.format) {
    case "email":
      return (
        <article aria-label={label} style={style} className={cn(PAPER, className)}>
          {top(<Mail size={14} aria-hidden />)}
          <dl className="mb-4 space-y-1 border-b border-line pb-3 text-sm" lang="de">
            {[
              ["Von", written.from],
              ["An", written.to],
              ["Betreff", written.subject],
            ].map(([key, value]) => (
              <div key={key} className="flex gap-2">
                <dt className="w-16 shrink-0 text-ink-2">{key}</dt>
                <dd className="min-w-0 break-words font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          {showEnglish && written.subjectEn && <p className="-mt-2 mb-3 text-sm text-ink-2">Subject: {written.subjectEn}</p>}
          <LetterBody {...written} showEnglish={showEnglish} />
        </article>
      );
    case "letter":
      return (
        <article aria-label={label} style={style} className={cn(PAPER, className)}>
          {top()}
          {(written.place || written.date) && (
            <p className="mb-4 text-right text-sm text-ink-2" lang="de">
              {[written.place, written.date].filter(Boolean).join(", ")}
            </p>
          )}
          <LetterBody {...written} showEnglish={showEnglish} />
        </article>
      );
    case "note":
    case "card":
      return (
        <article aria-label={label} style={style} className={cn(PAPER, written.format === "card" && "lb-postcard border-2", className)}>
          {top()}
          {written.heading && (
            <div className="mb-3">
              <p className={cn(written.format === "card" ? "text-title uppercase tracking-wide" : "text-title")} lang="de">
                {written.heading}
              </p>
              <English show={showEnglish}>{written.headingEn}</English>
            </div>
          )}
          <LetterBody {...written} showEnglish={showEnglish} />
        </article>
      );
    case "form":
      return (
        <article aria-label={label} style={style} className={cn(PAPER, className)}>
          {top()}
          <FormView form={written} showEnglish={showEnglish} />
        </article>
      );
    case "screen":
      return (
        <article aria-label={label} style={style} className={className}>
          {top(<Monitor size={14} aria-hidden />)}
          <div className="rounded-md border-4 border-ink-2 bg-ink p-4 text-center text-background">
            {written.heading && <p className="text-sm font-semibold uppercase tracking-wide opacity-80">{written.heading}</p>}
            {written.lines.map((line) => (
              <p key={line.id} className="text-title tabular-nums" lang="de">
                {line.de}
              </p>
            ))}
          </div>
          {showEnglish &&
            written.lines.map((line) =>
              line.en ? (
                <p key={line.id} className="mt-1 text-sm text-ink-2">
                  {line.en}
                </p>
              ) : null,
            )}
        </article>
      );
    case "chat":
      return (
        <article aria-label={label} style={style} className={cn("mx-auto w-full max-w-sm rounded-lg border-2 border-line bg-secondary/40 p-3", className)}>
          {top(<MessageSquare size={14} aria-hidden />)}
          <ul className="space-y-2">
            {written.messages.map((message) => {
              const isMine = message.who === lead;
              return (
                <li key={message.id} className={cn("flex flex-col", isMine ? "items-end" : "items-start")}>
                  {!isMine && <span className="px-2 text-xs font-semibold text-ink-2">{nameOf(message.who, message.name)}</span>}
                  <span className={cn("max-w-[85%] rounded-lg px-3 py-2", isMine ? "rounded-br-sm bg-brand text-brand-foreground" : "rounded-bl-sm border border-line bg-surface")}>
                    {isMine && <span className="sr-only">{nameOf(message.who)}: </span>}
                    <German tappable={!message.mistake}>{message.de}</German>
                    {showEnglish && <span className={cn("mt-0.5 block text-sm", isMine ? "opacity-90" : "text-ink-2")}>{message.en}</span>}
                  </span>
                  {message.time && <span className="px-2 text-xs text-ink-2">{message.time}</span>}
                </li>
              );
            })}
          </ul>
        </article>
      );
  }
}
