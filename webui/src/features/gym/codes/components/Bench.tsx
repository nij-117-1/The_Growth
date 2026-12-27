"use client";
/** The cipher bench: shift tester, letter counts and reference tables. Works on the text shown. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ALPHABET, MORSE, POLYBIUS, shiftText } from "../lib/ciphers";

const summary = "cursor-pointer py-2.5 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring";
const cell = "rounded border px-1.5 py-1 text-center font-mono text-xs";

export function Bench({ text }: { text: string }) {
  const [back, setBack] = useState(0);
  const counts = [...ALPHABET]
    .map((letter) => [letter, text.toUpperCase().split(letter).length - 1] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);

  return (
    <aside aria-label="Cipher bench" className="min-w-0 divide-y rounded-xl border bg-card px-4 py-2 text-sm">
      <h2 className="py-2 text-base font-semibold">Cipher bench</h2>
      <details>
        <summary className={summary}>Shift tester</summary>
        <div className="space-y-2 pb-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" className="size-11" aria-label="Shift back one less" onClick={() => setBack((n) => (n + 25) % 26)}>−</Button>
            <span role="status" className="min-w-24 text-center">Back {back}</span>
            <Button variant="outline" className="size-11" aria-label="Shift back one more" onClick={() => setBack((n) => (n + 1) % 26)}>+</Button>
          </div>
          <p className="whitespace-pre-wrap break-words font-mono">{shiftText(text, -back)}</p>
        </div>
      </details>
      <details>
        <summary className={summary}>Letter counts</summary>
        <div className="flex flex-wrap gap-1 pb-3">
          {counts.length ? counts.map(([letter, n]) => <span key={letter} className={cell}>{letter} {n}</span>) : <p className="text-muted-foreground">No letters in this text.</p>}
        </div>
      </details>
      <details>
        <summary className={summary}>Alphabet table</summary>
        <ul className="grid grid-cols-3 gap-1 pb-3 sm:grid-cols-4">
          {[...ALPHABET].map((letter, i) => (
            <li key={letter} className={cell}>{letter} {i + 1} ↔{ALPHABET[25 - i]}<br />{MORSE[i]}</li>
          ))}
        </ul>
      </details>
      <details>
        <summary className={summary}>5×5 letter grid</summary>
        <div className="grid w-fit grid-cols-6 gap-1 pb-3" role="img" aria-label="Five by five grid, rows and columns 1 to 5, A to Z with I and J sharing a cell">
          <span />
          {[1, 2, 3, 4, 5].map((n) => <b key={n} className={cell}>{n}</b>)}
          {[0, 1, 2, 3, 4].flatMap((row) => [
            <b key={`r${row}`} className={cell}>{row + 1}</b>,
            ...[...POLYBIUS.slice(row * 5, row * 5 + 5)].map((c) => <span key={c} className={cell}>{c === "I" ? "I/J" : c}</span>),
          ])}
        </div>
      </details>
    </aside>
  );
}
