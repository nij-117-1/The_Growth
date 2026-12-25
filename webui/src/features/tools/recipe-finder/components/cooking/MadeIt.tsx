"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveDishAction } from "../../cookbook/actions";
import { RESULTS, type DishInput } from "../../cookbook/dish";

/** Shrinks a photo in the browser to a small JPEG, so it can be kept with the dish. */
async function thumbnail(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 640 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.7);
}

export function MadeIt({ name, total_time, steps }: { name: string; total_time: string; steps: string[] }) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<DishInput["result"]>("great");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  const pickPhoto = async (file: File | undefined) => {
    setError("");
    setPhoto("");
    if (!file) return;
    try {
      setPhoto(await thumbnail(file));
    } catch {
      setError("Could not read this photo. Try another, or save without one.");
    }
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    start(async () => {
      setError("");
      try {
        const outcome = await saveDishAction({ name: name.slice(0, 150), total_time: total_time.slice(0, 60), steps: steps.slice(0, 40).map((s) => s.slice(0, 1000)), result, note, photo });
        if (!outcome.ok) return setError(outcome.error);
        setSaved(true);
        setOpen(false);
      } catch {
        setError("Could not save. Your text is kept. Try again.");
      }
    });
  };

  if (saved) {
    return <p role="status" className="flex min-h-11 items-center gap-2 text-sm">Saved. <Link className="underline" href="/tools/recipe-finder/cookbook">Open my cookbook</Link></p>;
  }
  if (!open) return <Button type="button" className="h-11" onClick={() => setOpen(true)}>I made it</Button>;
  return (
    <form onSubmit={save} className="w-full space-y-3 rounded-lg border border-border p-3 text-sm">
      <fieldset>
        <legend className="font-semibold">How was it?</legend>
        {(Object.keys(RESULTS) as DishInput["result"][]).map((key) => (
          <label key={key} className="flex min-h-11 items-center gap-2">
            <input type="radio" name={`result-${name}`} className="size-5 accent-primary" checked={result === key} onChange={() => setResult(key)} />
            {RESULTS[key]}
          </label>
        ))}
      </fieldset>
      <label className="block">How did it taste, and what went wrong? (optional)<Textarea maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <label className="block">Photo (optional)<input type="file" accept="image/*" className="block min-h-11 w-full py-2" onChange={(e) => void pickPhoto(e.target.files?.[0])} /></label>
      <p className="text-xs text-muted-foreground">A small copy of the photo is kept in your account. It is not sent to the AI. Delete the dish to remove it.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" disabled={pending}>{pending ? "Saving…" : "Save to cookbook"}</Button>
        <Button type="button" variant="ghost" className="h-11" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </form>
  );
}
