"use client";

/** Field picker and the views of Mastery. */
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addFieldAction, removeFieldAction, selectFieldAction } from "../actions";
import { LIMITS, type MasteryDoc, type MasteryResponse } from "../types";
import { ConfirmButton } from "./ConfirmButton";
import { Examine } from "./Examine";
import { HostileRoom } from "./HostileRoom";
import { Mistakes } from "./Mistakes";
import { Sources } from "./Sources";
import { Territory } from "./Territory";

/** Runs an action, shows what is happening and takes the saved document it returns. */
export type Run = (label: string, action: () => Promise<MasteryResponse>, done?: () => void) => void;

const VIEWS = [
  { key: "examine", label: "Examine" },
  { key: "room", label: "Hostile room" },
  { key: "territory", label: "Territory" },
  { key: "mistakes", label: "Mistakes" },
  { key: "sources", label: "Sources" },
] as const;
type View = (typeof VIEWS)[number]["key"];

export function MasteryApp({ initial, suggestion, today }: { initial: MasteryDoc; suggestion: string; today: string }) {
  const [doc, setDoc] = useState(initial);
  const [view, setView] = useState<View>(initial.fields.find((field) => field.id === initial.activeId)?.topics.length ? "examine" : "territory");
  const [name, setName] = useState(initial.fields.length ? "" : suggestion);
  const [error, setError] = useState("");
  const [busyLabel, setBusyLabel] = useState("");
  const [busy, startTransition] = useTransition();
  const field = doc.fields.find((item) => item.id === doc.activeId);

  const run: Run = (label, action, done) => {
    setError("");
    setBusyLabel(label);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) return setError(result.error);
        setDoc(result.doc);
        done?.();
      } catch {
        setError("Something went wrong. Your text is kept. Try again.");
      }
    });
  };

  const addForm = (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) run("Adding…", () => addFieldAction(name), () => { setName(""); setView("territory"); });
      }}
    >
      <Input aria-label="Field to master" value={name} maxLength={LIMITS.name} onChange={(event) => setName(event.target.value)} placeholder="Contract law, Kubernetes, classical cooking…" className="h-11 text-base sm:max-w-sm" />
      <Button type="submit" className="h-11" disabled={busy || !name.trim()}>Add field</Button>
    </form>
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Mastery</h1>
        <p className="text-sm text-muted-foreground">Find your weak spots before someone else does. Prove your field, topic by topic.</p>
      </header>

      {!field ? (
        <section className="space-y-2">
          <h2 className="font-semibold">Which field do you want to master?</h2>
          {addForm}
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Field"
              value={field.id}
              disabled={busy}
              onChange={(event) => run("Switching…", () => selectFieldAction(event.target.value))}
              className="h-11 max-w-full rounded-lg border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {doc.fields.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <details className="min-w-0">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Manage fields</summary>
              <div className="space-y-2 pt-1">
                {addForm}
                <ConfirmButton label="Remove this field" confirm={`Tap again to delete “${field.name}” and all its progress`} disabled={busy} onConfirm={() => run("Removing…", () => removeFieldAction(field.id))} />
              </div>
            </details>
          </div>

          <nav aria-label="Mastery views" className="flex flex-wrap gap-1">
            {VIEWS.map((item) => (
              <Button key={item.key} type="button" variant={view === item.key ? "secondary" : "ghost"} aria-current={view === item.key ? "page" : undefined} className="h-11" onClick={() => setView(item.key)}>
                {item.label}
                {item.key === "mistakes" && ` (${field.misses.filter((miss) => !miss.fixedDay).length})`}
              </Button>
            ))}
          </nav>
        </>
      )}

      <p role="status" className={busy ? "flex items-center gap-2 text-sm text-muted-foreground" : "sr-only"}>
        {busy && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
        {busy ? busyLabel : ""}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {field && (
        <div key={field.id}>
          <div hidden={view !== "examine"}>
            <Examine field={field} run={run} busy={busy} />
          </div>
          <div hidden={view !== "room"}>
            <HostileRoom field={field} run={run} busy={busy} active={view === "room"} />
          </div>
          {view === "territory" && <Territory field={field} today={today} run={run} busy={busy} onExam={() => setView("examine")} />}
          {view === "mistakes" && <Mistakes field={field} run={run} busy={busy} />}
          {view === "sources" && <Sources field={field} run={run} busy={busy} />}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Your field name, topics, answers, mistakes and source passages are sent to your AI model. They are saved to your account. Do not add
        private details about other people. AI can be wrong. Fields and their progress are shared across all your skills: a field is not tied to one skill yet.
      </p>
    </div>
  );
}
