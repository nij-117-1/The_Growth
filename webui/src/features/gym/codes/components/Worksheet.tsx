"use client";
/** A letter under every symbol: fill one and every copy of it fills too. Nothing is marked or guessed here. */
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { distinctSymbols, isBlank, readSheet, symbolsOf } from "../lib/worksheet";

export function Worksheet({ text, filled, onFill, onUse }: {
  text: string;
  filled: Record<string, string>;
  onFill: (next: Record<string, string>) => void;
  /** Left out once the case is closed. */
  onUse?: (answer: string) => void;
}) {
  const help = useId();
  const words = symbolsOf(text);
  if (!words) return null;
  const symbols = distinctSymbols(words);
  const done = symbols.filter((symbol) => filled[symbol]).length;

  /** A letter moves on to the next blank, so a word can be typed straight through. */
  const type = (input: HTMLInputElement, symbol: string, value: string) => {
    const letter = value.toUpperCase().replace(/[^A-Z]/g, "").slice(-1);
    onFill({ ...filled, [symbol]: letter });
    if (!letter) return;
    const all = [...(input.closest("[data-sheet]")?.querySelectorAll("input") ?? [])];
    all.slice(all.indexOf(input) + 1).find((next) => !next.value && next.dataset.symbol !== symbol)?.focus();
  };

  return (
    <div className="space-y-2">
      <p id={help} className="text-sm text-muted-foreground">
        Worksheet: type a letter under a symbol and every copy fills in. {done} of {symbols.length} symbols filled.
      </p>
      <div data-sheet className="flex flex-wrap gap-x-5 gap-y-3 rounded-lg border bg-muted p-3">
        {words.map((word, w) => (
          <span key={w} className="flex flex-wrap gap-1">
            {word.map((symbol, i) =>
              isBlank(symbol) ? (
                <label key={i} className="grid min-w-11 justify-items-center gap-1">
                  <span aria-hidden="true" className="font-mono text-base font-semibold">{symbol}</span>
                  <input
                    aria-label={`Letter for ${symbol.replaceAll(".", "dot ").replaceAll("-", "dash ").trim()}`}
                    aria-describedby={help}
                    data-symbol={symbol}
                    value={filled[symbol] ?? ""}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => type(e.target, symbol, e.target.value)}
                    className="h-11 w-11 rounded-md border border-input bg-background text-center font-mono text-base uppercase outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </label>
              ) : (
                <span key={i} className="self-start font-mono text-base">{symbol}</span>
              ),
            )}
          </span>
        ))}
      </div>
      {done > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="min-w-0 break-all font-mono text-base" aria-live="polite">{readSheet(words, filled)}</p>
          {onUse && (
            <>
              <Button type="button" variant="outline" className="h-11" disabled={done < symbols.length} onClick={() => onUse(readSheet(words, filled))}>Use as my answer</Button>
              <Button type="button" variant="ghost" className="h-11" onClick={() => onFill({})}>Clear sheet</Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
