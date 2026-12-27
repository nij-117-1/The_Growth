"use client";
/** "Try it this week": take one idea into real life, then say what happened. */
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmButton } from "../../progress/components/ConfirmButton";
import { addTryAction, deleteTryAction, reportTryAction } from "../actions";
import { MAX_HAPPENED, MAX_TRY, type Try } from "../lib/tries";

function Line({ label, max, button, onSave }: { label: string; max: number; button: string; onSave: (text: string) => Promise<{ ok: boolean }> }) {
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="space-y-1"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) return;
        startTransition(async () => {
          const result = await onSave(text).catch(() => ({ ok: false }));
          setFailed(!result.ok);
          if (result.ok) setText("");
        });
      }}
    >
      <label className="block space-y-1 text-sm font-medium">
        {label}
        <Input className="h-11 text-base" value={text} maxLength={max} onChange={(e) => setText(e.target.value)} />
      </label>
      <Button type="submit" variant="outline" className="h-11" disabled={pending || !text.trim()}>
        {pending ? "Saving…" : button}
      </Button>
      {failed && <p role="alert" className="text-sm text-destructive">Could not save. Try again.</p>}
    </form>
  );
}

export function Tries({ tries }: { tries: Try[] }) {
  return (
    <section aria-labelledby="create-tries" className="space-y-3 rounded-xl border bg-card p-4">
      <div>
        <h2 id="create-tries" className="font-semibold">Try it this week</h2>
        <p className="text-sm text-muted-foreground">Pick one idea and test a small version in real life, for example “cook the soup idea for one person”.</p>
        <p className="text-xs text-muted-foreground">Shared across all your skills. It is one list for this page.</p>
      </div>
      <Line label="The idea and your first small step" max={MAX_TRY} button="Add" onSave={addTryAction} />
      {tries.length === 0 && (
        <p className="text-sm text-muted-foreground">Nothing yet. For example: “ask three neighbours which bench they would use”.</p>
      )}
      <ul className="space-y-2">
        {tries.map((item) => (
          <li key={item.id} className="space-y-2 rounded-lg border p-3">
            <p className="font-medium break-words">{item.idea}</p>
            {item.happened ? (
              <p className="text-sm break-words">What happened: {item.happened}</p>
            ) : (
              <Line label="What happened when you tried it?" max={MAX_HAPPENED} button="Save" onSave={(text) => reportTryAction(item.id, text)} />
            )}
            <ConfirmButton label="Delete" confirm="Tap again to delete this idea" action={deleteTryAction.bind(null, item.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
