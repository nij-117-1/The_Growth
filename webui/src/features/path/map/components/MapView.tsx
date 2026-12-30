// Adopted design (design-lab, 2026-12-30). Differs on purpose: the "Your next step" card sits above the stages and holds the one action that matters (tick the next checkpoint, or move on), with progress beside it; stages are a numbered trail (done, here, ahead) with the current one open; manage actions (details, redraft, delete) are grouped and collapsed in the side column, so the main column stays about the path.
/** One path: its stages on the left, the things that manage it on the right. */
"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Check, ExternalLink, Loader2, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { isMoneyGoal, MONEY_NOTE } from "@/features/money/lib/topics";
import { cn } from "@/lib/utils";
import { PACKS, type ActionResult, type CareerPath, type Stage } from "../../types";
import {
  confirmPathAction,
  deletePathAction,
  redraftPathAction,
  saveDetailsAction,
  saveStagesAction,
  setStageAction,
  switchPathAction,
  tickAction,
} from "../actions";
import { progress } from "../lib/stages";
import { NOW_LIMIT } from "../types";
import { DetailFields, toDetails, type DetailValues } from "./DetailFields";
import { NextStep } from "./NextStep";
import { SEARCH_OFF } from "./SetupForm";
import { StageEditor } from "./StageEditor";
import { TwoTapButton } from "./TwoTapButton";

const PANEL = "rounded-xl border bg-card p-4";
const SUMMARY = "flex min-h-11 cursor-pointer items-center text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function MapView({ path, others }: { path: CareerPath; others: { id: string; goal: string; stage: string; next: { id: string; text: string } | null }[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState(false);
  const [stages, tick] = useOptimistic(path.stages, (list: Stage[], change: { id: string; done: boolean }) =>
    list.map((stage) => ({
      ...stage,
      checkpoints: stage.checkpoints.map((item) => (item.id === change.id ? { ...item, done: change.done } : item)),
    })),
  );

  function run<T>(action: () => Promise<ActionResult<T>>, done?: (data: T) => void, label = "", before?: () => void) {
    setError("");
    setBusy(label);
    startTransition(async () => {
      before?.();
      try {
        const result = await action();
        if (result.ok) done?.(result.data);
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Nothing was changed. Try again.");
      }
    });
  }

  const total = progress(stages);
  const currentIndex = Math.max(0, stages.findIndex((stage) => stage.id === path.stageId));
  const current = stages[currentIndex];
  const next = stages[currentIndex + 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {others.length > 1 && (
          <div role="group" aria-label="Your paths" className="flex min-w-0 flex-wrap gap-2">
            {others.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant={item.id === path.id ? "secondary" : "outline"}
                aria-pressed={item.id === path.id}
                disabled={pending || editing}
                className="min-h-11 max-w-64 md:min-h-8"
                onClick={() => item.id !== path.id && run(() => switchPathAction(item.id))}
              >
                {item.id === path.id && <Check aria-hidden />}
                <span className="truncate">{item.goal}</span>
              </Button>
            ))}
          </div>
        )}
        <Button asChild variant="ghost" className="min-h-11 md:min-h-8">
          <Link href="/path/map/new">
            <Plus aria-hidden /> New path
          </Link>
        </Button>
      </div>

      {path.aiDrafted && !editing && (
        <div className="space-y-2 rounded-xl border border-primary/40 bg-primary/5 p-4">
          <p className="text-sm font-semibold">AI-made draft. Check it before you rely on it.</p>
          <p className="text-sm text-muted-foreground">
            It can be wrong or out of date. Confirm requirements, dates and age limits with the official body, and change
            anything that does not fit you.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="min-h-11" disabled={pending} onClick={() => run(() => confirmPathAction(path.id))}>
              This looks right
            </Button>
            <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={() => setEditing(true)}>
              Change it
            </Button>
          </div>
        </div>
      )}

      {error && !editing && (
        <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {pending && busy && (
        <p role="status" className="flex items-center gap-2 text-sm font-medium">
          <Loader2 className="size-4 shrink-0 motion-safe:animate-spin" aria-hidden />
          {busy}
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold break-words">{path.goal}</h2>
              <p className="text-sm text-muted-foreground">
                {[path.field, path.country, path.hoursPerWeek !== null && `${path.hoursPerWeek} hours a week`].filter(Boolean).join(" · ")}
              </p>
            </div>
            {!editing && (
              <Button type="button" variant="outline" className="min-h-11 md:min-h-8" disabled={pending} onClick={() => { setError(""); setEditing(true); }}>
                <Pencil aria-hidden /> Edit stages
              </Button>
            )}
          </div>

          {editing ? (
            <StageEditor
              initial={path.stages}
              pending={pending}
              error={error}
              onSave={(list) => run(() => saveStagesAction(path.id, list), () => setEditing(false))}
              onCancel={() => { setError(""); setEditing(false); }}
            />
          ) : (
            <>
              <NextStep
                current={current}
                position={currentIndex + 1}
                next={next}
                done={total.done}
                total={total.total}
                pending={pending}
                onTick={(checkpointId, done) => run(() => tickAction(path.id, checkpointId, done), undefined, "", () => tick({ id: checkpointId, done }))}
                onMove={(stageId) => run(() => setStageAction(path.id, stageId))}
                onEdit={() => { setError(""); setEditing(true); }}
              />

              {stages.length === 0 ? (
                <div className={cn(PANEL, "space-y-2")}>
                  <p className="text-sm">This path has no stages. Press Edit stages to add the first one, for example “Learn the basics”.</p>
                </div>
              ) : (
                <ol className="relative space-y-3 before:absolute before:bottom-8 before:left-[1.125rem] before:top-8 before:w-px before:bg-border">
                  {stages.map((stage, index) => {
                    const here = index === currentIndex;
                    const count = progress([stage]);
                    const finished = count.total > 0 && count.done === count.total;
                    return (
                      <li key={`${stage.id}-${here}`} className="relative pl-12">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute left-0 top-3 flex size-9 items-center justify-center rounded-full border-2 bg-background text-sm font-semibold",
                            finished ? "border-primary bg-primary text-primary-foreground" : here ? "border-primary text-primary" : "border-border text-muted-foreground",
                          )}
                        >
                          {finished ? <Check className="size-4" /> : index + 1}
                        </span>
                        <details open={here} className={cn("rounded-xl border bg-card px-4 py-2", here && "border-primary")}>
                          <summary className="min-h-11 cursor-pointer py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                            <span className="font-semibold break-words">
                              Stage {index + 1}: {stage.title}
                            </span>{" "}
                            {here && <Badge>You are here</Badge>}
                            {finished && <Badge variant="secondary">Done</Badge>}
                            <span className="block text-xs text-muted-foreground">
                              {count.total ? `${count.done} of ${count.total} ticked` : "No checkpoints"}
                            </span>
                          </summary>
                          <div className="space-y-2 pb-2">
                            {stage.summary && <p className="text-sm text-muted-foreground break-words">{stage.summary}</p>}
                            <ul>
                              {stage.checkpoints.map((point) => (
                                <li key={point.id}>
                                  <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1 text-sm">
                                    <input
                                      type="checkbox"
                                      className="size-5 shrink-0 accent-primary"
                                      checked={point.done}
                                      disabled={pending}
                                      onChange={(event) => {
                                        const done = event.target.checked;
                                        run(() => tickAction(path.id, point.id, done), undefined, "", () => tick({ id: point.id, done }));
                                      }}
                                    />
                                    <span className={cn("min-w-0 break-words", point.done && "text-muted-foreground line-through")}>{point.text}</span>
                                  </label>
                                </li>
                              ))}
                            </ul>
                            {!here && (
                              <Button type="button" variant="outline" className="min-h-11 md:min-h-8" disabled={pending} onClick={() => run(() => setStageAction(path.id, stage.id))}>
                                I am at this stage now
                              </Button>
                            )}
                          </div>
                        </details>
                      </li>
                    );
                  })}
                </ol>
              )}
            </>
          )}
        </div>

        <aside aria-label="About this path" className="min-w-0 space-y-3">
          {!path.aiDrafted && current && (
            <Button asChild variant="outline" className="min-h-11 w-full">
              <Link href="/path">See what to do today</Link>
            </Button>
          )}

          {others.length > 1 && (
            <section className={cn(PANEL, "space-y-2")}>
              <h3 className="text-sm font-semibold">Your other goals</h3>
              {others.filter((item) => item.id !== path.id).map((item) => (
                <div key={item.id}>
                  <p className="text-sm font-medium break-words">{item.goal}</p>
                  <p className="text-xs text-muted-foreground break-words">{item.stage || "No stages yet"}</p>
                  {item.next && (
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                      <input
                        type="checkbox"
                        className="size-5 shrink-0 accent-primary"
                        checked={false}
                        disabled={pending}
                        onChange={() => run(() => tickAction(item.id, item.next!.id, true))}
                      />
                      <span className="min-w-0 break-words">{item.next.text}</span>
                    </label>
                  )}
                </div>
              ))}
            </section>
          )}

          <section aria-labelledby="path-sources" className={cn(PANEL, "space-y-2")}>
            <h3 id="path-sources" className="text-sm font-semibold">Sources</h3>
            {path.sources.length ? (
              <ul>
                {path.sources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2 text-sm underline underline-offset-4">
                      <ExternalLink className="size-4 shrink-0" aria-hidden />
                      <span className="min-w-0 break-words">{source.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No web sources are saved for this path.</p>
            )}
            <p className="text-xs text-muted-foreground">
              Rules differ by country and change. Confirm requirements with the official body. {PACKS[path.pack].safety}
              {isMoneyGoal(path.goal) && ` ${MONEY_NOTE}`}
            </p>
          </section>

          <section aria-labelledby="path-manage" className="space-y-3">
            <h3 id="path-manage" className="px-1 text-sm font-semibold">Manage this path</h3>
            <details className={PANEL}>
              <summary className={SUMMARY}>Edit goal and details</summary>
              <DetailsForm
                key={path.id}
                path={path}
                pending={pending}
                onSave={(values) => run(() => saveDetailsAction(path.id, toDetails(values)), () => toast.success("Details saved."))}
              />
            </details>

            <details className={PANEL}>
              <summary className={SUMMARY}>Draft again with AI</summary>
              <Redraft
                key={path.id}
                goal={path.goal}
                pending={pending}
                disabled={editing}
                onRun={(now) =>
                  run(
                    () => redraftPathAction(path.id, now),
                    (data) => (data.searched ? toast.success("New draft ready.") : toast.warning(SEARCH_OFF)),
                    "Searching the web and drafting your stages. This can take a minute or two.",
                  )
                }
              />
            </details>

            <TwoTapButton
              key={path.id}
              disabled={pending}
              className="w-full"
              confirmLabel={`Tap again to delete “${path.goal}” with its results, achievements, saved feedback and coach access`}
              onConfirm={() => run(() => deletePathAction(path.id), () => toast.success("Path deleted."))}
            >
              Delete this path
            </TwoTapButton>
          </section>
        </aside>
      </div>
    </div>
  );
}

function DetailsForm({ path, pending, onSave }: { path: CareerPath; pending: boolean; onSave: (values: DetailValues) => void }) {
  const [values, setValues] = useState<DetailValues>({
    goal: path.goal,
    field: path.field,
    pack: path.pack,
    country: path.country,
    hours: path.hoursPerWeek === null ? "" : String(path.hoursPerWeek),
  });
  const [invalid, setInvalid] = useState(false);
  return (
    <form
      // The side panel is narrow, so the field grids from setup stack here.
      className="space-y-3 pt-2 [&_.grid]:grid-cols-1"
      onSubmit={(event) => {
        event.preventDefault();
        if (!values.goal.trim() || !values.field.trim()) return setInvalid(true);
        onSave(values);
      }}
    >
      <DetailFields values={values} onChange={setValues} idPrefix="edit" invalid={invalid} />
      <Button type="submit" variant="outline" className="min-h-11" disabled={pending}>
        Save details
      </Button>
    </form>
  );
}

function Redraft({ goal, pending, disabled, onRun }: { goal: string; pending: boolean; disabled: boolean; onRun: (now: string) => void }) {
  const [now, setNow] = useState("");
  return (
    <div className="space-y-2 pt-2">
      <label htmlFor="redraft-now" className="block text-sm font-medium">
        Where are you now?<span className="font-normal text-muted-foreground"> (optional)</span>
      </label>
      <Textarea id="redraft-now" value={now} maxLength={NOW_LIMIT} rows={3} onChange={(event) => setNow(event.target.value)} />
      <p className="text-xs text-muted-foreground">
        This replaces all stages. Ticks stay only where a checkpoint has the same wording. Your goal, field, country, hours
        and this note go to the AI model; goal, field and country also go to a web search.
      </p>
      <TwoTapButton
        variant="outline"
        disabled={pending || disabled}
        confirmLabel={`Tap again to replace the stages of “${goal}”`}
        onConfirm={() => onRun(now)}
      >
        Draft again
      </TwoTapButton>
    </div>
  );
}
