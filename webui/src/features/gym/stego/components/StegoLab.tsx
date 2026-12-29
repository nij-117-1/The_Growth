"use client";
/** Steganography Lab: find hidden messages, hide one in text, and hide one in a picture. Nothing is saved or sent. */
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { buildFindDrill, type DrillAnswer } from "../lib/drill";
import {
  decodeUtf8,
  hideInPixels,
  hideWhitespace,
  hideZeroWidth,
  imageCapacityBytes,
  METHOD_NAMES,
  revealAnyText,
  revealFromPixels,
  TEXT_METHODS,
  visualiseHidden,
  type TextMethod,
} from "../lib/stego";

const card = "space-y-3 rounded-xl border bg-card p-4";
const field = "rounded-md border bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring";
const TABS = [
  { id: "find", label: "Find hidden" },
  { id: "text", label: "Hide in text" },
  { id: "picture", label: "Hide in picture" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const COVER_TEXT =
  "Delivery is confirmed for Thursday. Please keep the side gate open until the van has left.";
const COVER_LINES = Array.from({ length: 12 }, (_, i) => `Reminder ${i + 1}: check your bay before the shift ends.`).join("\n");

export function StegoLab() {
  const [tab, setTab] = useState<Tab>("find");
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Steganography Lab</h1>
        <p className="text-sm text-muted-foreground">
          Steganography hides that a message exists. Unlike encryption, anyone who finds the hidden part can read it, so
          the skill is spotting it. Everything here runs in your browser.
        </p>
        <Link href="/think/codes" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Back to Codebreaker</Link>
      </header>

      <div role="tablist" aria-label="Steganography modes" className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <Button key={item.id} role="tab" aria-selected={tab === item.id} variant={tab === item.id ? "default" : "outline"} className="h-11" onClick={() => setTab(item.id)}>
            {item.label}
          </Button>
        ))}
      </div>

      {tab === "find" && <FindDrill />}
      {tab === "text" && <HideText />}
      {tab === "picture" && <HidePicture />}
    </div>
  );
}

function FindDrill() {
  const [drill, setDrill] = useState<DrillAnswer[]>(() => buildFindDrill(8));
  const [flags, setFlags] = useState<(boolean | null)[]>(() => Array(8).fill(null));
  const [index, setIndex] = useState(0);
  const [marked, setMarked] = useState(false);

  const judged = flags.filter((value) => value !== null).length;
  const judge = (flagged: boolean) => {
    const next = flags.map((value, i) => (i === index ? flagged : value));
    setFlags(next);
    const open = next.findIndex((value) => value === null);
    if (open >= 0) setIndex(open);
  };
  const restart = () => {
    setDrill(buildFindDrill(8));
    setFlags(Array(8).fill(null));
    setIndex(0);
    setMarked(false);
  };

  const correct = drill.filter((answer, i) => flags[i] === answer.item.hidden).length;
  const current = drill[index];

  return (
    <section className={card} aria-label="Find hidden messages">
      <div className="space-y-1">
        <h2 className="font-semibold">Find the hidden messages</h2>
        <p className="text-sm text-muted-foreground">
          Some messages hide a secret in invisible characters or trailing spaces. Others look odd but are clean. Judge each one, then mark the set.
        </p>
      </div>

      <nav aria-label="Messages in this set" className="flex flex-wrap gap-2">
        {drill.map((answer, i) => (
          <Button key={answer.item.id} variant={i === index ? "secondary" : "outline"} className="h-10" aria-current={i === index} onClick={() => setIndex(i)}>
            #{i + 1} <span className="ml-1 text-xs text-muted-foreground">{flags[i] === null ? "open" : flags[i] ? "hidden" : "clean"}</span>
          </Button>
        ))}
      </nav>

      <div className="space-y-2">
        <p className="text-sm font-medium">Message {index + 1} of {drill.length}</p>
        <pre className="min-h-24 whitespace-pre-wrap break-words rounded-lg border bg-muted p-3 font-mono text-sm">{current.item.text}</pre>
        {marked && (
          <p className="font-mono text-xs text-muted-foreground">Shown with markers: {visualiseHidden(current.item.text)}</p>
        )}
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button variant={flags[index] === false ? "default" : "outline"} aria-pressed={flags[index] === false} className="h-12 sm:w-40" onClick={() => judge(false)}>Clean</Button>
          <Button variant={flags[index] === true ? "default" : "outline"} aria-pressed={flags[index] === true} className="h-12 sm:w-40" onClick={() => judge(true)}>Hidden</Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t pt-3">
        {!marked ? (
          <Button className="h-11" disabled={judged < drill.length} onClick={() => setMarked(true)}>Mark the set</Button>
        ) : (
          <p role="status" className="text-sm font-medium">{correct} of {drill.length} correct</p>
        )}
        <p className="text-sm text-muted-foreground">{judged} of {drill.length} judged</p>
        <Button variant="outline" className="h-11" onClick={restart}>New set</Button>
      </div>

      {marked && (
        <ul className="space-y-2 text-sm">
          {drill.map((answer, i) => {
            const right = flags[i] === answer.item.hidden;
            const found = revealAnyText(answer.item.text);
            return (
              <li key={answer.item.id} className="rounded-lg border p-3">
                <p className="font-medium">#{i + 1}: {right ? "Correct" : "Missed"} ({answer.item.hidden ? "hidden" : "clean"})</p>
                {answer.item.hidden && found ? (
                  <p className="text-muted-foreground">
                    Secret: <span className="font-mono text-foreground">{found.secret}</span> ({METHOD_NAMES[found.method]})
                  </p>
                ) : (
                  <p className="text-muted-foreground">No secret. The odd characters have ordinary jobs, or the line is just a sloppy copy.</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function HideText() {
  const [cover, setCover] = useState(COVER_TEXT);
  const [secret, setSecret] = useState("MEET AT NOON");
  const [method, setMethod] = useState<TextMethod>("zero-width");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [check, setCheck] = useState("");

  /** Swaps the default cover when it still is one of the two examples, so whitespace gets its 12 lines. */
  const chooseMethod = (next: TextMethod) => {
    setMethod(next);
    if (next === "whitespace" && cover === COVER_TEXT) setCover(COVER_LINES);
    if (next === "zero-width" && cover === COVER_LINES) setCover(COVER_TEXT);
  };

  const make = () => {
    setError("");
    setCheck("");
    try {
      const made = method === "zero-width" ? hideZeroWidth(cover, secret) : hideWhitespace(cover, secret);
      setOutput(made);
    } catch (caught) {
      setOutput("");
      setError(caught instanceof Error ? caught.message : "Could not hide that message.");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCheck("Copied. Paste it somewhere to see that it looks ordinary.");
    } catch {
      setCheck("Copy failed. Select the text and copy it by hand.");
    }
  };

  return (
    <section className={card} aria-label="Hide a message in text">
      <h2 className="font-semibold">Hide a message in text</h2>
      <label className="grid gap-1 text-sm font-medium">
        Cover text (what people see)
        <textarea value={cover} onChange={(e) => setCover(e.target.value)} rows={method === "whitespace" ? 6 : 3} className={field} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium">
          Secret (short, plain letters)
          <input value={secret} maxLength={60} onChange={(e) => setSecret(e.target.value)} className={`${field} h-11`} />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Method
          <select value={method} onChange={(e) => chooseMethod(e.target.value as TextMethod)} className={`${field} h-11`}>
            {TEXT_METHODS.map((item) => <option key={item} value={item}>{METHOD_NAMES[item]}</option>)}
          </select>
        </label>
      </div>
      <p className="text-xs text-muted-foreground">
        {method === "whitespace"
          ? "Whitespace needs 2 bits per line: a secret of n letters needs about 4 + 4n lines of cover. The example has 12 lines, enough for 2 letters."
          : "The secret is invisible. It sits after the first letter of the cover text."}
      </p>
      <Button className="h-11" onClick={make} disabled={!secret.trim()}>Hide message</Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {output && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Result (looks like ordinary text)</p>
          <pre className="whitespace-pre-wrap break-words rounded-lg border bg-muted p-3 font-mono text-sm">{output}</pre>
          <p className="font-mono text-xs text-muted-foreground">With markers: {visualiseHidden(output)}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="h-11" onClick={copy}>Copy</Button>
            <Button variant="outline" className="h-11" onClick={() => setCheck(revealAnyText(output)?.secret === secret ? "Found it: the secret reads back correctly." : "The secret did not read back.")}>
              Check it reads back
            </Button>
          </div>
          {check && <p role="status" className="text-sm">{check}</p>}
        </div>
      )}
    </section>
  );
}

function HidePicture() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [secret, setSecret] = useState("MEET AT NOON");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const size = 256;
  const capacity = useMemo(() => imageCapacityBytes(size, size), []);

  const drawCover = (ctx: CanvasRenderingContext2D) => {
    const gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, "#5b8def");
    gradient.addColorStop(1, "#f29e4c");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc((i * 73) % size, (i * 37) % size, 18 + (i % 5) * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const hideIt = () => {
    setError("");
    setResult("");
    setDownloadUrl("");
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return setError("This browser cannot draw the picture.");
    try {
      drawCover(ctx);
      const data = ctx.getImageData(0, 0, size, size);
      const stego = hideInPixels(data.data, new TextEncoder().encode(secret));
      ctx.putImageData(new ImageData(new Uint8ClampedArray(stego), size, size), 0, 0);
      canvas.toBlob((blob) => {
        if (blob) setDownloadUrl(URL.createObjectURL(blob));
      }, "image/png");
      setResult("Hidden. Save it as PNG. A JPEG, or a screenshot that re-compresses it, destroys the secret.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not hide that message.");
    }
  };

  const readFile = async (file: File) => {
    setError("");
    setResult("");
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("This browser cannot read the picture.");
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      const bytes = revealFromPixels(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
      const text = bytes ? decodeUtf8(bytes) : null;
      setResult(text ? `Found a hidden message: ${text}` : "No readable hidden message. The picture may be clean, or it was saved as a lossy format.");
    } catch {
      setError("This file could not be read. Use a PNG picture.");
    }
  };

  return (
    <section className={card} aria-label="Hide a message in a picture">
      <h2 className="font-semibold">Hide a message in a picture</h2>
      <p className="text-sm text-muted-foreground">
        The secret changes only the lowest bit of each colour. You cannot see the change. This picture can hold up to {capacity} bytes.
      </p>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="grid gap-1 text-sm font-medium">
          Secret
          <input value={secret} maxLength={capacity} onChange={(e) => setSecret(e.target.value)} className={`${field} h-11`} />
        </label>
        <Button className="h-11" onClick={hideIt} disabled={!secret.trim()}>Hide in a new picture</Button>
      </div>
      <canvas ref={canvasRef} width={size} height={size} className="max-w-full rounded-lg border" aria-label="Cover picture" />
      {downloadUrl && <a href={downloadUrl} download="cover.png" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Download cover.png</a>}

      <div className="space-y-2 border-t pt-3">
        <label className="grid gap-1 text-sm font-medium">
          Check a PNG for a hidden message
          <input type="file" accept="image/png" className="text-sm" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
        </label>
      </div>
      {result && <p role="status" className="text-sm">{result}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
