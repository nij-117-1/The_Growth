"use client";

/** Promises you made, checked once a week. No score and no streak. */
import { Handshake } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/features/common/components/states";
import { PageHeader } from "@/features/common/components/page-header";
import type { ActionResult } from "@/features/gym/types";
import { addPromiseAction, checkPromiseAction, deletePromiseAction } from "../actions";
import type { Promised } from "../lib/model";
import { groupPromises, promiseSummary, type PromiseSection } from "./promise-sections";
import { TwoTapDelete } from "./TwoTapDelete";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the weekly check is its own
// section at the top, with the question asked in plain words; promises are grouped by what
// needs doing; kept ones read quieter and sit last; the empty state gives examples to tap
// into the field; saving and error messages sit under the form, next to the input.
// Counts only, so there is still no score or streak.
const EXAMPLES = ["Call Gran on Sunday", "Send Sam the notes by Friday", "Water the plants while away"] as const;

const SECTION_TITLES: Record<PromiseSection, { title: string; hint: string }> = {
  due: { title: "Time to check", hint: "Checked once a week. Did you keep these?" },
  open: { title: "Open", hint: "Still ahead of you." },
  missed: { title: "Not kept", hint: "It happens. Telling the person early helps." },
  kept: { title: "Kept", hint: "Done." },
};

export function Promises({ initial, today }: { initial: Promised[]; today: string }) {
  const [list, setList] = useState(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const groups = groupPromises(list, today);
  const summary = promiseSummary(groups);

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

  const fillExample = (example: string) => {
    setText(example);
    inputRef.current?.focus();
  };

  const renderItem = (item: Promised, section: PromiseSection) => (
    <li key={item.id} className={`space-y-3 rounded-xl border bg-card p-4 ${section === "kept" ? "text-muted-foreground" : ""}`}>
      <p className="text-sm font-medium break-words">{item.text}</p>
      {section === "due" && <p className="text-sm font-semibold">Did you keep it?</p>}
      <p className="text-xs text-muted-foreground">
        Made {item.createdDay}.{" "}
        {section === "kept" ? "Kept." : section === "missed" ? "Not kept." : section === "due" ? "Time for the weekly check." : "Open."}
      </p>
      {section === "missed" && (
        <p className="text-sm">
          It happens. Telling the person early and plainly helps.{" "}
          <Link href="/personal/feel" className="inline-flex min-h-11 items-center underline underline-offset-4">Practise an apology</Link>
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {item.status !== "kept" && (
          <Button type="button" variant="outline" className="h-11" disabled={pending} onClick={() => run(() => checkPromiseAction(item.id, "kept"), "Marked as kept.")}>
            Kept it
          </Button>
        )}
        <Button type="button" variant="ghost" className="h-11" disabled={pending} onClick={() => run(() => checkPromiseAction(item.id, "open"), section === "due" || section === "open" ? "Will check again in a week." : "Reopened.")}>
          {section === "due" || section === "open" ? "Still working on it" : "Reopen"}
        </Button>
        {(section === "due" || section === "open") && (
          <Button type="button" variant="ghost" className="h-11" disabled={pending} onClick={() => run(() => checkPromiseAction(item.id, "missed"), "Noted.")}>
            Could not keep it
          </Button>
        )}
        <TwoTapDelete what={`promise: ${item.text}`} disabled={pending} onDelete={() => run(() => deletePromiseAction(item.id), "Deleted.")} />
      </div>
    </li>
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <PageHeader icon={Handshake} title="Promises I made" description="Trust grows when people do what they said. Write only what you want to. Look back once a week." />

      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) return;
          run(() => addPromiseAction(text), "Added.", () => setText(""));
        }}
      >
        <label className="flex-1 space-y-1 text-sm font-medium">
          New promise
          <Input ref={inputRef} value={text} maxLength={200} placeholder="Call Gran on Sunday" className="h-11 text-base" onChange={(e) => setText(e.target.value)} />
        </label>
        <Button type="submit" className="h-11" disabled={pending || !text.trim()}>Add</Button>
      </form>

      <div aria-live="polite" className="text-sm empty:hidden">
        {pending ? <span role="status" className="text-muted-foreground">Saving…</span> : status && <span role="status">{status}</span>}
      </div>
      {error && <ErrorState message={error} />}

      {list.length === 0 ? (
        <EmptyState
          icon={Handshake}
          title="No promises yet"
          action={
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
              {EXAMPLES.map((example) => (
                <Button key={example} type="button" variant="outline" className="h-11" onClick={() => fillExample(example)}>
                  {example}
                </Button>
              ))}
            </div>
          }
        >
          Write one small thing you will do. Tap an example to fill it in, then Add.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {summary && <p className="text-sm text-muted-foreground">{summary}</p>}
          {(Object.keys(SECTION_TITLES) as PromiseSection[]).map((section) =>
            groups[section].length === 0 ? null : (
              <section key={section} aria-labelledby={`promises-${section}`} className="space-y-2">
                <div>
                  <h2 id={`promises-${section}`} className="text-sm font-semibold">
                    {SECTION_TITLES[section].title} <span className="font-normal text-muted-foreground">({groups[section].length})</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">{SECTION_TITLES[section].hint}</p>
                </div>
                <ul className="space-y-2">{groups[section].map((item) => renderItem(item, section))}</ul>
              </section>
            ),
          )}
        </div>
      )}
    </div>
  );
}
