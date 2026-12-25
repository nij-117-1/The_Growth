"use client";
/** Shows what to change, lets the writer try, and only then shows the AI version. */
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function FixItFirst({ active, original, hints, children }: { active: boolean; original: string; hints: string[]; children: ReactNode }) {
  const [mine, setMine] = useState(original);
  const [revealed, setRevealed] = useState(false);
  if (!active) return children;
  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Your turn first</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {hints.map((hint, i) => (
            <li key={i} dir="auto">{hint}</li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">These AI-generated notes say what to change. Your version is not saved or sent.</p>
        <Textarea aria-label="Your own rewrite" className="min-h-32 text-base" dir="auto" value={mine} onChange={(event) => setMine(event.target.value)} />
        {!revealed && <Button type="button" className="h-11" onClick={() => setRevealed(true)}>Show the AI version</Button>}
      </div>
      {revealed && children}
    </div>
  );
}
