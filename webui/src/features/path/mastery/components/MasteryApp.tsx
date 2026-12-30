"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: one "Next step" card with a single primary button sits above the views (the page tells you what to do, not only what exists); a progress line is always visible; first-run shows tappable field examples and the three steps; loading and errors use the shared state blocks; the five views stay as tabs.

/** Field picker and the views of Mastery. */
import { useState, useTransition } from "react";
import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/features/common/components/page-header";
import { ErrorState, LoadingState } from "@/features/common/components/states";
import { addFieldAction, draftTopicsAction, removeFieldAction, selectFieldAction, startExamAction } from "../actions";
import { fieldProgress, nextStep } from "../lib/next-step";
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

/** Fields people commonly master. Tapping one fills the name box; nothing is saved until they add it. */
const EXAMPLES = ["Maritime insurance", "Kubernetes", "Classical cooking", "Contract law"];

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

  const step = field && view !== "examine" ? nextStep(field, today) : null;
  const progress = field ? fieldProgress(field, today) : null;
  const takeStep = () => {
    if (!field || !step) return;
    if (step.kind === "resume") return setView("examine");
    if (step.kind === "draft") return run("Drafting topics…", () => draftTopicsAction(field.id), () => setView("territory"));
    run("Writing your question…", () => startExamAction(field.id, null), () => setView("examine"));
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <PageHeader icon={GraduationCap} title="Mastery" description="Find your weak spots before someone else does. Prove your field, topic by topic." />

      {!field ? (
        <section className="space-y-4 rounded-xl border bg-card p-4">
          <div className="space-y-1">
            <h2 className="font-semibold">Which field do you want to master?</h2>
            <p className="text-sm text-muted-foreground">Name one field. Then the AI drafts its topics, and you are examined one question at a time.</p>
          </div>
          {addForm}
          <div className="flex flex-wrap gap-2" aria-label="Examples">
            <span className="w-full text-xs text-muted-foreground">Examples, tap to use one:</span>
            {EXAMPLES.map((example) => (
              <Button key={example} type="button" variant="outline" className="h-11" onClick={() => setName(example)}>{example}</Button>
            ))}
          </div>
          <ol className="grid gap-2 text-sm sm:grid-cols-3">
            <li className="rounded-lg border border-border p-3"><span className="font-semibold">1. Name a field</span></li>
            <li className="rounded-lg border border-border p-3"><span className="font-semibold">2. Draft or add topics</span></li>
            <li className="rounded-lg border border-border p-3"><span className="font-semibold">3. Prove each one</span>, from Recall to Teach</li>
          </ol>
        </section>
      ) : (
        <>
          <div className="space-y-3">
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
            {progress && (
              <div className="space-y-1">
                <ul aria-label="Progress" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <li><span className="font-semibold text-foreground">{progress.levels} of {progress.maxLevels}</span> levels proven</li>
                  <li><span className="font-semibold text-foreground">{progress.openMistakes}</span> open {progress.openMistakes === 1 ? "mistake" : "mistakes"}</li>
                  <li><span className="font-semibold text-foreground">{progress.due}</span> due for a check</li>
                </ul>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-2 rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
                    style={{ width: `${progress.maxLevels ? Math.round((progress.levels / progress.maxLevels) * 100) : 0}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {step && (
            <section aria-labelledby="next-heading" className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">Next step</p>
                <h2 id="next-heading" className="font-semibold break-words">{step.title}</h2>
                <p className="text-sm text-muted-foreground break-words">{step.body}</p>
              </div>
              <Button type="button" className="h-11 shrink-0" disabled={busy} onClick={takeStep}>{step.action}</Button>
            </section>
          )}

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

      {busy && <LoadingState label={busyLabel} />}
      {error && <ErrorState message={error} />}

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
