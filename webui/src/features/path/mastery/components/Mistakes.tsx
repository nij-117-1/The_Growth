"use client";

/** What the person got wrong, certain mistakes first. */
import { removeMissAction } from "../actions";
import type { Field, Miss } from "../types";
import { ConfirmButton } from "./ConfirmButton";
import type { Run } from "./MasteryApp";

export function Mistakes({ field, run, busy }: { field: Field; run: Run; busy: boolean }) {
  const open = field.misses.filter((miss) => !miss.fixedDay).sort((a, b) => Number(b.sure) - Number(a.sure));
  const fixed = field.misses.filter((miss) => miss.fixedDay);

  const card = (miss: Miss) => (
    <li key={miss.id} className="space-y-1 rounded-xl border bg-card p-3 text-sm break-words">
      <p className="text-xs text-muted-foreground">
        {field.topics.find((topic) => topic.id === miss.topicId)?.title} · {miss.day}
        {miss.sure && " · you were certain"}
      </p>
      <p><span className="font-semibold">You: </span>{miss.wrong}</p>
      <p><span className="font-semibold">Correct (AI): </span>{miss.right}</p>
      <ConfirmButton label="Delete" confirm="Tap again to delete this mistake" disabled={busy} onConfirm={() => run("Deleting…", () => removeMissAction(field.id, miss.id))} />
    </li>
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-3">
      {open.length ? <ul className="space-y-3">{open.map(card)}</ul> : <p className="text-sm text-muted-foreground">No open mistakes. Take an exam and misses will collect here until you get them right.</p>}
      {fixed.length > 0 && (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Fixed ({fixed.length})</summary>
          <ul className="space-y-3">{fixed.map(card)}</ul>
        </details>
      )}
    </div>
  );
}
