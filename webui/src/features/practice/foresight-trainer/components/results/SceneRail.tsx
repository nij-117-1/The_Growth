/** Where you are in the scenario: one step per scene, with the coach's score and your forecast hits. */
"use client";

import { cn } from "@/lib/utils";
import type { ForesightSession } from "../../types";

export function SceneRail({ session }: { session: ForesightSession }) {
  const { scenario, sceneNumber, complete, history, seen } = session;
  return (
    <ol aria-label="Scenes" className="flex gap-1.5">
      {Array.from({ length: scenario.max_scenes }, (_, index) => index + 1).map((number) => {
        const record = history.find((item) => item.scene_number === number);
        const marks = seen?.[number];
        const now = !complete && number === sceneNumber;
        return (
          <li key={number} aria-current={now ? "step" : undefined} className="min-w-0 flex-1">
            <span
              aria-hidden
              className={cn("block h-1.5 rounded-full", record ? "bg-primary" : now ? "bg-primary/40" : "bg-muted")}
            />
            <span className={cn("mt-1 block text-xs tabular-nums", now ? "font-semibold" : "text-muted-foreground")}>
              <span className="sr-only">Scene </span>
              {number}
              {record && (
                <>
                  <span className="sr-only">, coach score </span>
                  <span className="max-sm:sr-only"> · {record.overall_score.toFixed(1)}</span>
                </>
              )}
              {marks && (
                <span className="max-sm:sr-only">
                  {" "}
                  · saw {marks.marked.length}/{marks.total}
                </span>
              )}
              {now && <span className="max-sm:sr-only"> · now</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
