"use client";

/** Trusted text the examiner judges against. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addSourceAction, removeSourceAction } from "../actions";
import { LIMITS, type Field } from "../types";
import { ConfirmButton } from "./ConfirmButton";
import type { Run } from "./MasteryApp";

export function Sources({ field, run, busy }: { field: Field; run: Run; busy: boolean }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const ready = title.trim() !== "" && text.trim().length >= 20;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <p className="text-sm text-muted-foreground">
        Paste passages from books, papers or notes you trust. Without them, verdicts show as not verified. Up to {LIMITS.sources} passages.
      </p>
      {field.sources.length === 0 && (
        <p className="rounded-xl border bg-card p-3 text-sm text-muted-foreground">
          No passages yet. Example: title “Chapter 3: Offer and acceptance”, then one paragraph copied from your course book.
        </p>
      )}
      <ul className="space-y-2">
        {field.sources.map((source) => (
          <li key={source.id} className="rounded-xl border bg-card p-3">
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center font-medium break-all">{source.title}</summary>
              <p className="max-h-60 overflow-y-auto text-sm break-words whitespace-pre-wrap">{source.text}</p>
            </details>
            <ConfirmButton label="Remove" confirm="Tap again to remove this source" disabled={busy} onConfirm={() => run("Removing…", () => removeSourceAction(field.id, source.id))} />
          </li>
        ))}
      </ul>
      {field.sources.length < LIMITS.sources && (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (ready) run("Saving source…", () => addSourceAction(field.id, title, text), () => { setTitle(""); setText(""); });
          }}
        >
          <label className="block space-y-1 text-sm font-medium">
            Where it is from
            <Input value={title} maxLength={LIMITS.title} onChange={(event) => setTitle(event.target.value)} placeholder="Book, chapter or page" className="h-11 text-base" />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            The passage (at least 20 characters)
            <Textarea value={text} maxLength={LIMITS.sourceText} onChange={(event) => setText(event.target.value)} className="min-h-32 text-base" />
          </label>
          <Button type="submit" className="h-11" disabled={busy || !ready}>Add source</Button>
        </form>
      )}
    </div>
  );
}
