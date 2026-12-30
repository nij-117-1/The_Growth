"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: each measure chip shows its latest value so all numbers are visible at once; "since last time" gives a signed amount and says better or worse, instead of "1 pieces higher"; a progress meter shows the way from the first result to the target. The empty-path example is in page.tsx.

import { useState, useTransition } from "react";
import { Download, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Metric, PackId, Score } from "../../types";
import { deleteMetricAction, saveMetricAction } from "../actions";
import { type Change, describeChange, progressToTarget } from "../lib/compare";
import { toCsv } from "../lib/csv";
import { summarize, type Summary } from "../lib/stats";
import { formatDate, formatValue, STARTERS, type Starter } from "../lib/values";
import { ConfirmDelete } from "./ConfirmDelete";
import { History } from "./History";
import { MeasureForm } from "./MeasureForm";
import { ResultForm } from "./ResultForm";
import { ScoreChart } from "./ScoreChart";

interface Props {
  pathId: string;
  pack: PackId;
  metrics: Metric[];
  scores: Score[];
  today: string;
}

function download(metrics: Metric[], scores: Score[], today: string) {
  // The byte order mark lets Excel read accented letters correctly.
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(metrics, scores)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `scoreboard-${today}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function Starters({ pathId, pack, taken, onAdded }: { pathId: string; pack: PackId; taken: Set<string>; onAdded: (id: string) => void }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const options = STARTERS[pack].filter((s) => !taken.has(s.name.toLowerCase()));
  if (!options.length) return null;

  function add({ name, unit, better }: Starter) {
    setError("");
    start(async () => {
      const result = await saveMetricAction({ pathId, name, unit, better, target: "" }).catch(() => ({
        ok: false as const,
        error: "That could not be saved. Check your connection and try again.",
      }));
      if (result.ok) onAdded(result.data);
      else setError(result.error);
    });
  }

  return (
    <div className="space-y-2">
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((starter) => (
          <li key={starter.name}>
            <button
              type="button"
              disabled={pending}
              onClick={() => add(starter)}
              className="flex h-full min-h-11 w-full items-start gap-2 rounded-xl border border-border bg-card p-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <Plus className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-medium">{starter.name}</span>
                <span className="block text-sm text-muted-foreground">{starter.hint}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {pending ? "Adding…" : ""}
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-bold break-words">{value}</dd>
      {detail && <dd className="text-sm text-muted-foreground">{detail}</dd>}
    </div>
  );
}

function lastTimeDetail(last: Change | null, overall: Change | null): string {
  if (!last) return "Shows after your second result";
  const now = last.verdict === "same" ? "No change since last time" : `${last.verdict === "better" ? "Better" : "Worse"} than last time`;
  return overall ? `${now}. Since the first: ${overall.headline}` : now;
}

function Stats({ metric, summary }: { metric: Metric; summary: Summary }) {
  const { latest, best, previous, first, ordered } = summary;
  if (!latest || !best) return null;
  const last = previous ? describeChange(metric, latest.value, previous.value) : null;
  const overall = previous && first && ordered.length > 2 ? describeChange(metric, latest.value, first.value) : null;
  return (
    <dl className="grid gap-2 sm:grid-cols-3">
      <Stat label="Personal best" value={formatValue(best.value, metric.unit)} detail={formatDate(best.date)} />
      <Stat label="Latest" value={formatValue(latest.value, metric.unit)} detail={formatDate(latest.date)} />
      <Stat label="Since last time" value={last ? last.headline : "—"} detail={lastTimeDetail(last, overall)} />
    </dl>
  );
}

export function Scoreboard({ pathId, pack, metrics, scores, today }: Props) {
  const [chosen, setChosen] = useState("");
  const [form, setForm] = useState<"new" | "edit" | null>(null);
  const lastScored = [...scores].sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.metricId;
  const metric = metrics.find((m) => m.id === chosen) ?? metrics.find((m) => m.id === lastScored) ?? metrics[0];
  const taken = new Set(metrics.map((m) => m.name.toLowerCase()));

  function saved(id: string) {
    setChosen(id);
    setForm(null);
  }

  if (!metric) {
    return form === "new" ? (
      <MeasureForm pathId={pathId} onDone={saved} onCancel={() => setForm(null)} />
    ) : (
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Pick your first number to track</h2>
        <p className="text-muted-foreground">Choose one that matters for your goal. You can add more later.</p>
        <Starters pathId={pathId} pack={pack} taken={taken} onAdded={saved} />
        <Button type="button" variant="outline" className="min-h-11" onClick={() => setForm("new")}>
          Make my own measure
        </Button>
      </section>
    );
  }

  const summary = summarize(metric, scores);
  const progress = summary.first && summary.best ? progressToTarget(metric, summary.first.value, summary.best.value) : null;
  const percent = progress === null ? null : Math.round(progress * 100);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choose a measure">
        {metrics.map((m) => {
          const latest = summarize(m, scores).latest;
          return (
            <Button
              key={m.id}
              type="button"
              variant="outline"
              aria-pressed={m.id === metric.id}
              className={cn("h-auto min-h-11 max-w-full py-2 whitespace-normal", m.id === metric.id && "border-primary bg-muted dark:border-primary")}
              onClick={() => {
                setChosen(m.id);
                setForm(null);
              }}
            >
              <span className="flex flex-col items-start gap-0.5 text-left">
                <span className="font-medium break-words">{m.name}</span>
                <span className="text-sm font-normal text-muted-foreground">{latest ? `Latest ${formatValue(latest.value, m.unit)}` : "No results yet"}</span>
              </span>
            </Button>
          );
        })}
        <Button type="button" variant="ghost" className="min-h-11" onClick={() => setForm("new")} aria-expanded={form === "new"}>
          <Plus aria-hidden="true" /> Add measure
        </Button>
      </div>

      {form === "new" && (
        <div className="space-y-3">
          <Starters pathId={pathId} pack={pack} taken={taken} onAdded={saved} />
          <MeasureForm pathId={pathId} onDone={saved} onCancel={() => setForm(null)} />
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="Add a result" className="rounded-xl border border-border bg-card p-4 lg:col-start-2 lg:row-start-1">
          <h2 className="mb-3 text-lg font-semibold break-words">Add a result: {metric.name}</h2>
          <ResultForm key={metric.id} metric={metric} today={today} />
        </section>

        <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
          {form === "edit" ? (
            <MeasureForm key={metric.id} pathId={pathId} metric={metric} onDone={saved} onCancel={() => setForm(null)} />
          ) : (
            <div className="space-y-1">
              <h2 className="text-lg font-semibold break-words">{metric.name}</h2>
              <p className="text-sm text-muted-foreground">
                {metric.better === "higher" ? "Higher is better" : "Lower is better"}
                {metric.target !== null && ` · Target ${formatValue(metric.target, metric.unit)}`}
                {summary.targetReached && " · Target reached"}
                {summary.toTarget !== null && ` · ${metric.unit === "%" ? `${Number(summary.toTarget.toFixed(2))} points` : formatValue(summary.toTarget, metric.unit)} to go from your best`}
              </p>
              {percent !== null && (
                <div className="space-y-1 pt-1">
                  <div
                    role="progressbar"
                    aria-label={`Progress to the target for ${metric.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    aria-valuetext={`${percent}% of the way from your first result to your target`}
                    className="h-2 max-w-md overflow-hidden rounded-full bg-muted"
                  >
                    <div className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-500" style={{ width: `${percent}%` }} />
                  </div>
                  <p className="text-sm text-muted-foreground">{percent}% of the way from your first result to your target</p>
                </div>
              )}
              <div className="flex flex-wrap items-start gap-1">
                <Button type="button" variant="ghost" className="min-h-11" onClick={() => setForm("edit")}>
                  <Pencil aria-hidden="true" /> Change measure or target
                </Button>
                <ConfirmDelete
                  key={metric.id}
                  label="Delete measure"
                  what={`“${metric.name}” and its ${summary.ordered.length} ${summary.ordered.length === 1 ? "result" : "results"}`}
                  action={() => deleteMetricAction(metric.id)}
                />
              </div>
            </div>
          )}

          {summary.ordered.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-muted-foreground">
              No results yet. Add your first one and it becomes your starting point.
            </p>
          ) : (
            <>
              <Stats metric={metric} summary={summary} />
              <ScoreChart metric={metric} summary={summary} />
              <History key={metric.id} metric={metric} ordered={summary.ordered} bestId={summary.best?.id} today={today} />
            </>
          )}
        </div>
      </div>

      {scores.length > 0 && (
        <Button type="button" variant="outline" className="min-h-11" onClick={() => download(metrics, scores, today)}>
          <Download aria-hidden="true" /> Download all results (CSV)
        </Button>
      )}
    </div>
  );
}
