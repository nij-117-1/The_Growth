"use client";
/** Pieces the three benches share: class names, and the inspector view of a message. */
import { clueCounts, inspectLine, splitTrailing } from "../lib/stego";

export const panel = "rounded-xl border border-border bg-card p-4 sm:p-5";
export const field =
  "w-full min-w-0 rounded-lg border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring";
export const linkButton =
  "inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface Lenses {
  invisible: boolean;
  endings: boolean;
}

export const BOTH: Lenses = { invisible: true, endings: true };

const chip = "mx-px inline-block rounded-sm bg-primary px-1 text-[0.65rem] leading-4 font-semibold text-primary-foreground";

/**
 * The message as the lenses show it. The marks are decoration for the eye: the counts under it say
 * the same in words, so a screen reader is not read hundreds of marks.
 */
export function Specimen({ text, lenses }: { text: string; lenses: Lenses }) {
  const clues = clueCounts(text);
  const notes = [
    lenses.invisible ? `${clues.invisible} invisible ${clues.invisible === 1 ? "character" : "characters"}` : null,
    lenses.endings ? `${clues.paddedLines} of ${clues.lines} ${clues.lines === 1 ? "line ends" : "lines end"} in spaces or tabs` : null,
  ].filter(Boolean);

  return (
    <div className="space-y-2">
      <pre
        // Scrolls when long, so it takes focus for keyboard scrolling.
        tabIndex={0}
        role="group"
        aria-label="Message"
        className="max-h-80 min-h-24 overflow-auto rounded-lg border border-border bg-background p-3 font-mono text-sm leading-6 break-words whitespace-pre-wrap outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {text.split("\n").map((line, i) => {
          const { body, trailing } = lenses.endings ? splitTrailing(line) : { body: line, trailing: "" };
          return (
            <span key={i}>
              {i > 0 && "\n"}
              {lenses.invisible
                ? inspectLine(body).map((glyph, k) =>
                    glyph.invisible ? (
                      <span key={k} aria-hidden className={chip}>{glyph.text}</span>
                    ) : (
                      <span key={k}>{glyph.text}</span>
                    ),
                  )
                : body}
              {Array.from(trailing, (char, k) => (
                <span key={`t${k}`} aria-hidden className={chip}>{char === "\t" ? "→" : "·"}</span>
              ))}
            </span>
          );
        })}
      </pre>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {notes.length ? `Lens reading: ${notes.join(". ")}.` : ""}
      </p>
    </div>
  );
}
