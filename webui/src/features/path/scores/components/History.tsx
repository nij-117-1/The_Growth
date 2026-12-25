"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Metric, Score } from "../../types";
import { deleteScoreAction } from "../actions";
import { formatDate, formatValue } from "../lib/values";
import { ConfirmDelete } from "./ConfirmDelete";
import { ResultForm } from "./ResultForm";

const FIRST_PAGE = 8;

function Row({ metric, score, isBest, today }: { metric: Metric; score: Score; isBest: boolean; today: string }) {
  const [editing, setEditing] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const text = `${formatValue(score.value, metric.unit)} from ${formatDate(score.date)}`;

  useEffect(() => {
    if (!editing && returnFocus.current) editRef.current?.focus();
    returnFocus.current = editing;
  }, [editing]);

  if (editing) {
    return (
      <li className="py-3">
        <ResultForm metric={metric} today={today} score={score} onDone={() => setEditing(false)} />
      </li>
    );
  }
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <div className="min-w-0">
        <p className="font-medium">
          {formatValue(score.value, metric.unit)}
          {isBest && <span className="ml-2 rounded-md bg-muted px-1.5 py-0.5 text-xs">Personal best</span>}
        </p>
        <p className="text-sm break-words text-muted-foreground">
          {formatDate(score.date)}
          {score.note && ` · ${score.note}`}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <Button ref={editRef} type="button" variant="ghost" className="min-h-11" onClick={() => setEditing(true)} aria-label={`Edit ${text}`}>
          <Pencil aria-hidden="true" /> Edit
        </Button>
        <ConfirmDelete what={text} action={() => deleteScoreAction(score.id)} />
      </div>
    </li>
  );
}

/** Newest first. */
export function History({ metric, ordered, bestId, today }: { metric: Metric; ordered: Score[]; bestId?: string; today: string }) {
  const [all, setAll] = useState(false);
  const newest = [...ordered].reverse();
  return (
    <section aria-label="All results" className="space-y-1">
      <h3 className="font-semibold">Results ({ordered.length})</h3>
      <ul className="divide-y divide-border">
        {(all ? newest : newest.slice(0, FIRST_PAGE)).map((score) => (
          <Row key={score.id} metric={metric} score={score} isBest={score.id === bestId} today={today} />
        ))}
      </ul>
      {newest.length > FIRST_PAGE && (
        <Button type="button" variant="outline" className="min-h-11" onClick={() => setAll(!all)} aria-expanded={all}>
          {all ? "Show fewer" : `Show all ${newest.length}`}
        </Button>
      )}
    </section>
  );
}
