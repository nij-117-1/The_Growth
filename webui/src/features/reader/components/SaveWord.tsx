"use client";

/** Save the selected word with your own meaning, for spaced review in My Words. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveReaderWordAction } from "../actions/words";

export function SaveWord({ text }: { text: string }) {
  const [meaning, setMeaning] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const result = await saveReaderWordAction(text, meaning);
      setStatus(result.ok ? `Saved to My Words (${result.language}).` : result.error);
    } catch {
      setStatus("Could not save the word. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="text-sm">
      <summary className="flex min-h-11 cursor-pointer items-center">Save this word</summary>
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <Input aria-label="What it means, in your words" placeholder="What it means" className="h-11 text-base" maxLength={500} value={meaning} onChange={(event) => setMeaning(event.target.value)} />
        <Button type="submit" variant="outline" className="h-11" disabled={busy || !meaning.trim()}>Save</Button>
      </form>
      <p role="status" className="text-muted-foreground">{status}</p>
    </details>
  );
}
