"use client";

import { useState, useTransition } from "react";
import { Download, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Metric, PackId, Score } from "../../types";
import { deleteMetricAction, saveMetricAction } from "../actions";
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

function compare(metric: Metric, now: number, then: number): string {
  const gap = Math.abs(now - then);
  if (gap < 0.005) return "Same";
  const amount = metric.unit === "%" ? `${Number(gap.toFixed(2))} points` : formatValue(gap, metric.unit);
  return `${amount} ${now > then ? "higher" : "lower"}`;
}

function Stats({ metric, summary }: { metric: Metric; summary: Summary }) {
  const { latest, best, previous, first } = summary;
  if (!latest || !best) return null;
  return (
    <dl className="grid gap-2 sm:grid-cols-3">
      <Stat label="Personal best" value={formatValue(best.value, metric.unit)} detail={formatDate(best.date)} />
      <Stat label="Latest" value={formatValue(latest.value, metric.unit)} detail={formatDate(latest.date)} />
      <Stat
        label="Since last time"
        value={previous ? compare(metric, latest.value, previous.value) : "—"}
        detail={previous && first && summary.ordered.length > 2 ? `Since the first: ${compare(metric, latest.value, first.value).toLowerCase()}` : undefined}
      />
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
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choose a measure">
        {metrics.map((m) => (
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
            {m.name}
          </Button>
        ))}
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
