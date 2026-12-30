"use client";
/** Hide a message in the lowest colour bits of a picture, and check a picture for one. */
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { decodeUtf8, hideInPixels, imageCapacityBytes, revealFromPixels } from "../lib/stego";
import { field, linkButton, panel } from "./shared";

const SAMPLE = 256;
/** A larger own picture is scaled down to this before hiding, so the browser stays quick. */
const MAX_SIDE = 1600;

/** The sample cover is picture content, not page colour, so it looks the same in both themes. */
function drawSample(ctx: CanvasRenderingContext2D) {
  const gradient = ctx.createLinearGradient(0, 0, SAMPLE, SAMPLE);
  gradient.addColorStop(0, "#5b8def");
  gradient.addColorStop(1, "#f29e4c");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SAMPLE, SAMPLE);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc((i * 73) % SAMPLE, (i * 37) % SAMPLE, 18 + (i % 5) * 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Reads the exact stored values: no colour conversion, which would disturb the lowest bits. */
const bitmapOf = (file: File) => createImageBitmap(file, { colorSpaceConversion: "none", premultiplyAlpha: "none" });

export function HidePicture() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [secret, setSecret] = useState("MEET AT NOON");
  const [own, setOwn] = useState<{ bitmap: ImageBitmap; name: string } | null>(null);
  const [made, setMade] = useState<{ url: string; changed: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const [checked, setChecked] = useState<{ ok: boolean; text: string } | null>(null);

  const scale = own ? Math.min(1, MAX_SIDE / Math.max(own.bitmap.width, own.bitmap.height)) : 1;
  const width = own ? Math.max(1, Math.round(own.bitmap.width * scale)) : SAMPLE;
  const height = own ? Math.max(1, Math.round(own.bitmap.height * scale)) : SAMPLE;
  const capacity = imageCapacityBytes(width, height);
  const size = new TextEncoder().encode(secret).length;

  /** Draws the untouched cover. White goes underneath, because see-through pixels lose their bits. */
  const paintCover = () => {
    const ctx = canvasRef.current?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    if (!own) drawSample(ctx);
    else {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(own.bitmap, 0, 0, width, height);
    }
    return ctx;
  };

  useEffect(() => {
    paintCover();
    // Repainted only when the cover changes.
  }, [own]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    if (made) URL.revokeObjectURL(made.url);
  }, [made]);

  const chooseCover = async (file: File) => {
    setError("");
    setMade(null);
    try {
      setOwn({ bitmap: await bitmapOf(file), name: file.name });
    } catch {
      setError("That file is not a picture this browser can read. Your cover is unchanged.");
    }
  };

  const hideIt = () => {
    setError("");
    setMade(null);
    const canvas = canvasRef.current;
    const ctx = paintCover();
    if (!canvas || !ctx) return setError("This browser cannot draw the picture.");
    try {
      const data = ctx.getImageData(0, 0, width, height);
      const stego = hideInPixels(data.data, new TextEncoder().encode(secret));
      const changed = stego.reduce((n, value, i) => (value === data.data[i] ? n : n + 1), 0);
      ctx.putImageData(new ImageData(new Uint8ClampedArray(stego), width, height), 0, 0);
      canvas.toBlob((blob) => {
        if (blob) setMade({ url: URL.createObjectURL(blob), changed, total: width * height * 3 });
        else setError("This browser could not save the picture.");
      }, "image/png");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not hide that message.");
    }
  };

  const check = async (file: File) => {
    setChecked(null);
    try {
      const bitmap = await bitmapOf(file);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No canvas");
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      const bytes = revealFromPixels(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
      const text = bytes ? decodeUtf8(bytes) : null;
      setChecked({
        ok: true,
        text: text ? `Found a hidden message: ${text}` : "No readable hidden message. The picture may be clean, or it was saved as a lossy format.",
      });
    } catch {
      setChecked({ ok: false, text: "This file could not be read. Use a PNG picture." });
    }
  };

  const fileClass =
    "block min-h-11 w-full min-w-0 text-sm font-normal file:mr-3 file:h-11 file:cursor-pointer file:rounded-lg file:border file:border-input file:bg-background file:px-3 file:text-sm file:font-medium file:text-foreground";

  return (
    <section className="grid items-start gap-4 lg:grid-cols-2" aria-label="Hide a message in a picture">
      <div className={cn(panel, "space-y-3")}>
        <h2 className="font-semibold">Hide a message in a picture</h2>
        <p className="text-sm text-muted-foreground">
          The secret changes only the lowest bit of each colour, too little to see. Your pictures stay in this browser.
        </p>
        <div className="grid gap-1 text-sm">
          <label htmlFor="stego-picture-secret" className="font-medium">Secret</label>
          <input id="stego-picture-secret" aria-describedby="stego-picture-room" value={secret} onChange={(e) => { setSecret(e.target.value); setMade(null); }} className={cn(field, "h-11")} />
          <span id="stego-picture-room" className="text-muted-foreground">{size} of {capacity} bytes used</span>
        </div>
        <label className="grid gap-1 text-sm font-medium">
          Cover: the sample, or your own picture
          <input type="file" accept="image/*" className={fileClass} onChange={(e) => e.target.files?.[0] && chooseCover(e.target.files[0])} />
        </label>
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          role="img"
          aria-label={own ? `Cover picture: ${own.name}` : "Cover picture: sample"}
          className="h-auto max-h-64 max-w-full rounded-lg border border-border"
        />
        <Button className="h-11 w-full sm:w-auto" onClick={hideIt} disabled={!secret.trim() || size > capacity}>
          {own ? "Hide in this picture" : "Hide in a new picture"}
        </Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {made && (
          <div className="space-y-1 rounded-lg bg-muted p-3 text-sm">
            <p role="status">Hidden. Save it as PNG. A JPEG, or a screenshot that re-compresses it, destroys the secret.</p>
            <p>
              {made.changed.toLocaleString("en-US")} of {made.total.toLocaleString("en-US")} colour values changed, each by 1 step in 255.
            </p>
            <a href={made.url} download="cover.png" className={linkButton}>Download cover.png</a>
          </div>
        )}
      </div>

      <div className={cn(panel, "space-y-3")}>
        <h2 className="font-semibold">Check a picture</h2>
        <p className="text-sm text-muted-foreground">
          Download a picture from the left, then open it here. It finds messages hidden by this lab&apos;s method only.
        </p>
        <label className="grid gap-1 text-sm font-medium">
          Check a PNG for a hidden message
          <input
            type="file"
            accept="image/png"
            className={fileClass}
            onChange={(e) => {
              const file = e.target.files?.[0];
              // Cleared so the same file can be checked again.
              e.target.value = "";
              if (file) void check(file);
            }}
          />
        </label>
        {checked && (
          <p role={checked.ok ? "status" : "alert"} className={cn("text-sm break-words", !checked.ok && "text-destructive")}>
            {checked.text}
          </p>
        )}
      </div>
    </section>
  );
}
