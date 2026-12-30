/** All techniques by stage. Stages and techniques are <details>; passing is the learner's own self-check, with undo. */
"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { localDay } from "../../practice-log/lib/dates";
import { setPassedAction } from "../actions";
import { nextStep, stageProgress } from "../lib/next-step";
import type { MartialArtsData, TechniqueStatus, TechniqueView } from "../types";
import { callCoach, errorClass } from "./shared";

const STATUS_LABEL: Record<TechniqueStatus, string> = { locked: "Locked", ready: "Ready", drilling: "Drilling", passed: "Passed" };

const STATUS_CLASS: Record<TechniqueStatus, string> = {
  locked: "border-dashed border-border text-muted-foreground",
  ready: "border-border text-foreground",
  drilling: "border-border bg-muted text-foreground",
  passed: "border-primary bg-primary text-primary-foreground",
};

interface Props {
  title: string;
  stages: MartialArtsData["curriculum"]["stages"];
  techniques: TechniqueView[];
  onData: (data: MartialArtsData) => void;
}

export function TechniquePath({ title, stages, techniques, onData }: Props) {
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const names = new Map(techniques.map((t) => [t.id, t.name]));
  const passed = new Set(techniques.filter((t) => t.status === "passed").map((t) => t.id));
  // The stage with the next technique starts open; the other stages stay short until the learner opens them.
  const openStage = nextStep(techniques).technique?.stage ?? null;

  function setPassed(id: string, value: boolean) {
    setError(null);
    setSavingId(id);
    startTransition(async () => {
      const r = await callCoach(() => setPassedAction(id, value, localDay(new Date())));
      if (r.ok) onData(r.data);
      else setError({ id, text: r.error });
    });
  }

  return (
    <aside aria-label="Technique path" className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-3 text-card-foreground sm:p-4">
      <header>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground tabular-nums">
          {passed.size} of {techniques.length} passed by self-check
        </p>
      </header>

      {stages.map((stage) => {
        const counts = stageProgress(techniques, stage.number);
        return (
          <details key={stage.number} open={openStage === stage.number} className="rounded-xl border border-border">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold">
                  Stage {stage.number}: {stage.title}
                </h3>
                <p className="text-xs text-muted-foreground">{stage.goal}</p>
              </div>
              <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                {counts.passed} of {counts.total} passed
              </span>
            </summary>
            <div className="space-y-2 border-t border-border p-2">
              {techniques
                .filter((t) => t.stage === stage.number)
                .map((t) => {
                  const needs = t.requires.filter((id) => !passed.has(id)).map((id) => names.get(id) ?? id);
                  const saving = pending && savingId === t.id;
                  return (
                    <details key={t.id} className="rounded-xl border border-border">
                      <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                        <span className="min-w-0">{t.name}</span>
                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs ${STATUS_CLASS[t.status]}`}>{STATUS_LABEL[t.status]}</span>
                      </summary>
                      <div className="space-y-2 border-t border-border p-3 text-sm">
                        {t.status === "locked" && needs.length > 0 ? <p className="font-medium">Pass first: {needs.join(", ")}.</p> : null}
                        <div>
                          <h4 className="font-medium">Cues</h4>
                          <ul className="list-disc pl-5">
                            {t.cues.map((c) => (
                              <li key={c}>{c}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-medium">Common mistakes</h4>
                          <ul className="list-disc pl-5">
                            {t.mistakes.map((m) => (
                              <li key={m}>{m}</li>
                            ))}
                          </ul>
                        </div>
                        <p>
                          <span className="font-medium">Drill: </span>
                          {t.drill}
                        </p>
                        <p>
                          <span className="font-medium">Pass test: </span>
                          {t.passTest}
                        </p>
                        {t.progress.timesDrilled > 0 ? (
                          <p className="text-xs text-muted-foreground">
                            Drilled {t.progress.timesDrilled} {t.progress.timesDrilled === 1 ? "time" : "times"}
                            {t.progress.lastDrilledOn ? `, last on ${t.progress.lastDrilledOn}` : ""}
                          </p>
                        ) : null}
                        {t.status === "ready" ? <p className="text-xs text-muted-foreground">Drill it in a finished session before you can pass it.</p> : null}
                        {error?.id === t.id ? (
                          <p role="alert" className={errorClass}>
                            {error.text}
                          </p>
                        ) : null}
                        {t.status !== "locked" ? (
                          <Button type="button" variant="outline" className="h-11 w-full sm:h-9" disabled={pending || (t.status !== "passed" && t.progress.timesDrilled < 1)} onClick={() => setPassed(t.id, t.status !== "passed")}>
                            {saving ? "Saving…" : t.status === "passed" ? "Undo pass" : "I passed this"}
                            <span className="sr-only">: {t.name}</span>
                          </Button>
                        ) : null}
                      </div>
                    </details>
                  );
                })}
            </div>
          </details>
        );
      })}
    </aside>
  );
}
