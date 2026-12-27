"use client";

/** Promises you made, checked once a week. No score and no streak. */
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/features/gym/types";
import { addPromiseAction, checkPromiseAction, deletePromiseAction } from "../actions";
import { needsCheck, type Promised } from "../lib/model";
import { TwoTapDelete } from "./TwoTapDelete";

export function Promises({ initial, today }: { initial: Promised[]; today: string }) {
  const [list, setList] = useState(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (work: () => Promise<ActionResult<Promised[]>>, done: string, after?: () => void) => {
    setError("");
    setStatus("");
    startTransition(async () => {
      try {
        const result = await work();
        if (!result.ok) return setError(result.error);
        setList(result.data);
        setStatus(done);
        after?.();
      } catch {
        setError("Could not save. Try again.");
      }
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Promises I made</h1>
        <p className="text-sm text-muted-foreground">Trust grows when people do what they said. Write only what you want to. Look back once a week.</p>
      </header>
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => addPromiseAction(text), "Added.", () => setText(""));
        }}
      >
        <label className="flex-1 space-y-1 text-sm font-medium">
          New promise
          <Input value={text} maxLength={200} placeholder="Call Gran on Sunday" className="h-11 text-base" onChange={(e) => setText(e.target.value)} />
        </label>
        <Button type="submit" className="h-11" disabled={pending || !text.trim()}>Add</Button>
      </form>
      {list.length === 0 ? (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Nothing yet. For example: “Send Sam the notes by Friday”.</p>
      ) : (
        <ul className="space-y-2">
          {list.map((item) => (
            <li key={item.id} className="space-y-2 rounded-xl border bg-card p-3">
              <p className="text-sm font-medium break-words">{item.text}</p>
              <p className="text-xs text-muted-foreground">
                Made {item.createdDay}.{" "}
                {item.status === "kept" ? "Kept." : item.status === "missed" ? "Not kept." : needsCheck(item, today) ? "Time for the weekly check: did you keep it?" : "Open."}
              </p>
              {item.status === "missed" && (
                <p className="text-sm">
                  It happens. Telling the person early and plainly helps. <Link href="/wellbeing/feel" className="inline-flex min-h-11 items-center underline underline-offset-4">Practise an apology</Link>
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {item.status !== "kept" && <Button type="button" variant="outline" className="h-11" disabled={pending} onClick={() => run(() => checkPromiseAction(item.id, "kept"), "Marked as kept.")}>Kept it</Button>}
                <Button type="button" variant="ghost" className="h-11" disabled={pending} onClick={() => run(() => checkPromiseAction(item.id, "open"), "Will check again in a week.")}>{item.status === "open" ? "Still working on it" : "Reopen"}</Button>
                {item.status === "open" && <Button type="button" variant="ghost" className="h-11" disabled={pending} onClick={() => run(() => checkPromiseAction(item.id, "missed"), "Noted.")}>Could not keep it</Button>}
                <TwoTapDelete what={`promise: ${item.text}`} disabled={pending} onDelete={() => run(() => deletePromiseAction(item.id), "Deleted.")} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="text-sm">{status}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
