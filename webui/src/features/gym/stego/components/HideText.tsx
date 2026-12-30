"use client";
/** Hide a message in text. The result updates as you type, next to what an inspector would see. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  hideWhitespace,
  hideZeroWidth,
  METHOD_NAMES,
  padLines,
  revealAnyText,
  TEXT_METHODS,
  whitespaceLinesNeeded,
  type TextMethod,
} from "../lib/stego";
import { BOTH, field, panel, Specimen } from "./shared";

const COVER_TEXT =
  "Delivery is confirmed for Thursday. Please keep the side gate open until the van has left.";
const COVER_LINES = padLines("", 12);

function hide(cover: string, secret: string, method: TextMethod): { output: string; error: string } {
  if (!secret.trim()) return { output: "", error: "" };
  try {
    return { output: method === "zero-width" ? hideZeroWidth(cover, secret) : hideWhitespace(cover, secret), error: "" };
  } catch (caught) {
    return { output: "", error: caught instanceof Error ? caught.message : "Could not hide that message." };
  }
}

export function HideText() {
  const [cover, setCover] = useState(COVER_TEXT);
  const [secret, setSecret] = useState("MEET AT NOON");
  const [method, setMethod] = useState<TextMethod>("zero-width");
  const [copied, setCopied] = useState<{ text: string; note: string } | null>(null);

  const { output, error } = hide(cover, secret, method);
  const lines = cover ? cover.split("\n").length : 0;
  const needed = whitespaceLinesNeeded(secret);
  const short = method === "whitespace" && secret.trim() !== "" && needed > lines && needed <= 4 + 4 * 255;

  /** Swaps the default cover when it still is one of the two examples, so whitespace gets its lines. */
  const chooseMethod = (nextMethod: TextMethod) => {
    setMethod(nextMethod);
    if (nextMethod === "whitespace" && cover === COVER_TEXT) setCover(COVER_LINES);
    if (nextMethod === "zero-width" && cover === COVER_LINES) setCover(COVER_TEXT);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied({ text: output, note: "Copied. Paste it somewhere to see that it looks ordinary." });
    } catch {
      setCopied({ text: output, note: "Copy failed. Select the result text and copy it by hand." });
    }
  };

  return (
    <section className="grid items-start gap-4 lg:grid-cols-2" aria-label="Hide a message in text">
      <div className={cn(panel, "space-y-3")}>
        <h2 className="font-semibold">Hide a message in text</h2>
        <label className="grid gap-1 text-sm font-medium">
          Secret (short, plain letters)
          <input value={secret} maxLength={60} onChange={(e) => setSecret(e.target.value)} className={cn(field, "h-11")} />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Method
          <select value={method} onChange={(e) => chooseMethod(e.target.value as TextMethod)} className={cn(field, "h-11")}>
            {TEXT_METHODS.map((item) => <option key={item} value={item}>{METHOD_NAMES[item]}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Cover text (what people see)
          <textarea value={cover} onChange={(e) => setCover(e.target.value)} rows={method === "whitespace" ? 8 : 4} className={field} />
        </label>
        <p className="text-sm text-muted-foreground">
          {method === "whitespace"
            ? `Each line end holds a little of the secret. This secret needs ${needed} lines; your cover has ${lines}.`
            : "The secret is written in invisible characters after the first letter of the cover text."}
        </p>
        {short && (
          <Button variant="outline" className="h-11" onClick={() => setCover(padLines(cover, needed))}>
            Add {needed - lines} lines to the cover
          </Button>
        )}
      </div>

      <div className={cn(panel, "space-y-3")}>
        <h2 className="font-semibold">Result</h2>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!output && !error && (
          <p className="text-sm text-muted-foreground">Type a secret, such as MEET AT NOON, and the result appears here.</p>
        )}
        {output && (
          <>
            <p className="text-sm font-medium">What people see</p>
            <pre
              tabIndex={0}
              role="group"
              aria-label="Result text"
              className="max-h-60 overflow-auto rounded-lg border border-border bg-background p-3 font-mono text-sm break-words whitespace-pre-wrap outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {output}
            </pre>
            <Button className="h-11 w-full sm:w-auto" onClick={copy}>Copy result</Button>
            {copied?.text === output && <p role="status" className="text-sm">{copied.note}</p>}
            <p className="border-t border-border pt-3 text-sm font-medium">What an inspector sees</p>
            <Specimen text={output} lenses={BOTH} />
            <p className="text-sm break-words">
              Reads back as: <strong className="font-mono">{revealAnyText(output)?.secret ?? "nothing"}</strong>
            </p>
          </>
        )}
        <p className="text-xs text-muted-foreground">
          This hides that a message exists. It does not encrypt it. Nothing here is sent or saved.
        </p>
      </div>
    </section>
  );
}
