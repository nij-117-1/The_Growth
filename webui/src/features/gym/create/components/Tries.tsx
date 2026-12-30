"use client";
/**
 * "Try it this week": take one idea into real life, then say what happened.
 * Ideas still waiting for a result come first, so the next step is always at the top.
 */
import { useState, useTransition } from "react";
import { CircleCheckBig, Hourglass, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/features/common/components/states";
import { ConfirmButton } from "../../progress/components/ConfirmButton";
import { addTryAction, deleteTryAction, reportTryAction } from "../actions";
import { EXAMPLE_TRIES, MAX_HAPPENED, MAX_TRY, splitTries, type Try } from "../lib/tries";

type AddStatus = "idle" | "saved" | "failed";

/** Adds one idea. The text stays in the box if saving fails. */
function AddTry({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const [status, setStatus] = useState<AddStatus>("idle");
  const [pending, startTransition] = useTransition();
  const idea = value.trim();
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!idea) return;
        startTransition(async () => {
          const result = await addTryAction(idea).catch(() => ({ ok: false }));
          setStatus(result.ok ? "saved" : "failed");
          if (result.ok) onChange("");
        });
      }}
    >
      <label htmlFor="create-try-idea" className="block text-sm font-medium">
        The idea and your first small step
      </label>
      <Input
        id="create-try-idea"
        className="h-11 text-base"
        value={value}
        maxLength={MAX_TRY}
        placeholder="For example: ask three neighbours which bench they would use"
        onChange={(event) => {
          setStatus("idle");
          onChange(event.target.value);
        }}
      />
      <Button type="submit" variant="outline" className="w-full sm:w-auto" disabled={pending || !idea}>
        {pending ? "Saving…" : "Add"}
      </Button>
      {status === "saved" && <p role="status" className="text-sm text-muted-foreground">Added. Try it in real life, then tell us what happened.</p>}
      {status === "failed" && <p role="alert" className="text-sm text-destructive">Could not save. Your idea is still in the box, so try again.</p>}
    </form>
  );
}

/** Records what happened for one idea. */
function ReportTry({ id }: { id: string }) {
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) return;
        startTransition(async () => {
          const result = await reportTryAction(id, text).catch(() => ({ ok: false }));
          // On success the idea moves to Done and this form unmounts, so only a failure sets state.
          if (!result.ok) setFailed(true);
        });
      }}
    >
      <label htmlFor={`happened-${id}`} className="block text-sm font-medium">
        What happened when you tried it?
      </label>
      <Input
        id={`happened-${id}`}
        className="h-11 text-base"
        value={text}
        maxLength={MAX_HAPPENED}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" variant="outline" disabled={pending || !text.trim()}>
        {pending ? "Saving…" : "Save"}
      </Button>
      {failed && <p role="alert" className="text-sm text-destructive">Could not save. Your answer is still in the box, so try again.</p>}
    </form>
  );
}

function TryList({ items }: { items: Try[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id} className="space-y-2 rounded-lg border p-3">
          <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
            {item.happened ? (
              <>
                <CircleCheckBig className="size-3.5" aria-hidden="true" /> Done
              </>
            ) : (
              <>
                <Hourglass className="size-3.5" aria-hidden="true" /> Waiting for a result
              </>
            )}
          </p>
          <p className="font-medium break-words">{item.idea}</p>
          {item.happened ? <p className="text-sm break-words">What happened: {item.happened}</p> : <ReportTry id={item.id} />}
          <ConfirmButton label="Delete" confirm="Tap again to delete this idea" action={deleteTryAction.bind(null, item.id)} />
        </li>
      ))}
    </ul>
  );
}

export function Tries({ tries }: { tries: Try[] }) {
  const [draft, setDraft] = useState("");
  const { waiting, done } = splitTries(tries);
  return (
    <section id="create-tries" aria-labelledby="create-tries-title" className="scroll-mt-4 space-y-4 rounded-xl border bg-card p-4">
      <div className="space-y-1">
        <h2 id="create-tries-title" className="font-semibold">Try it this week</h2>
        <p className="text-sm text-muted-foreground">Pick one idea and test a small version in real life, for example “cook the soup idea for one person”.</p>
        <p className="text-xs text-muted-foreground">Shared across all your skills. It is one list for this page.</p>
      </div>

      <AddTry value={draft} onChange={setDraft} />

      {tries.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="No tries yet"
          action={
            <div className="flex w-full flex-col gap-2">
              {EXAMPLE_TRIES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setDraft(example)}
                  className="min-h-11 rounded-lg border bg-background px-3 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
                >
                  {example}
                </button>
              ))}
            </div>
          }
        >
          Start with one small idea. Choose an example to fill the box, or write your own.
        </EmptyState>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {waiting.length} waiting for a result · {done.length} done
          </p>
          {waiting.length > 0 && <TryList items={waiting} />}
          {done.length > 0 && (
            <details className="rounded-lg border bg-background p-3" open={waiting.length === 0}>
              <summary className="flex min-h-11 cursor-pointer items-center rounded font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Done ({done.length})
              </summary>
              <div className="pt-2">
                <TryList items={done} />
              </div>
            </details>
          )}
        </>
      )}
    </section>
  );
}
