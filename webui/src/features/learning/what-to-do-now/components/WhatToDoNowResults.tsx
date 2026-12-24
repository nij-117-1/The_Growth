// src/features/learning/what-to-do-now/components/WhatToDoNowResults.tsx
/** The result: a checklist of next actions, then the time check, things to avoid, and the checkpoint. */
"use client";

import { useState } from "react";
import { Ban, Check, ChevronDown, ChevronUp, Clock, Compass, Copy, Flag, Lightbulb, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "@/features/learning/explainer/components/ResultCallout";
import { cn } from "@/lib/utils";
import type { NextAction, WhatToDoNowResult } from "../types";

export function WhatToDoNowResults({
  result,
  stale = false,
  onToggle,
}: {
  result: WhatToDoNowResult | null;
  /** True when the form has changed since this plan was generated. */
  stale?: boolean;
  onToggle: (index: number) => void;
}) {
  const [whyOpen, setWhyOpen] = useState(false);

  if (!result) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            <Compass className="size-5 text-muted-foreground" />
          </div>
          <h2 className="font-semibold">No next actions yet</h2>
          <p className="text-sm text-muted-foreground">Tell it your goals and where you are right now. It returns the next one to three actions.</p>
          <p className="text-xs text-muted-foreground">
            Example: goals &quot;Finish the Android report by Friday&quot;, situation &quot;I have 2 hours free and I&apos;m tired.&quot;
          </p>
        </CardContent>
      </Card>
    );
  }

  const hasReasons = result.doNow.some((item) => item.goal.trim() !== "" || item.reason.trim() !== "");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <ListChecks className="size-4" />
          Next actions
        </h2>
        <Button type="button" variant="outline" size="sm" className="max-sm:size-11 max-sm:px-0" onClick={() => copyPlan(result)}>
          <Copy />
          <span className="max-sm:sr-only">Copy</span>
        </Button>
      </div>

      {result.generatedAt ? (
        <div className="space-y-1" role="status">
          <p className="text-xs text-muted-foreground">Generated at {formatGeneratedAt(result.generatedAt)}</p>
          {stale ? (
            <p className="text-xs font-medium">Inputs changed since this plan. Run Get next actions again to refresh it.</p>
          ) : null}
        </div>
      ) : null}

      {result.doNow.length === 0 ? (
        <p className="text-sm text-muted-foreground">No actions came back. Start a new plan to try again.</p>
      ) : (
        <Card className="divide-y overflow-hidden p-0">
          {result.doNow.map((item, index) => (
            <ActionRow key={`${item.action}-${index}`} item={item} index={index} onToggle={() => onToggle(index)} />
          ))}
        </Card>
      )}

      {hasReasons ? (
        <Card>
          <CardContent className="space-y-3">
            <Button
              type="button"
              variant="ghost"
              className="h-auto min-h-11 justify-between px-0 hover:bg-transparent"
              aria-expanded={whyOpen}
              aria-controls="wtdn-why-panel"
              onClick={() => setWhyOpen((open) => !open)}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Lightbulb className="size-4" />
                Why these steps
              </span>
              {whyOpen ? <ChevronUp /> : <ChevronDown />}
            </Button>
            {whyOpen ? (
              <div id="wtdn-why-panel" className="space-y-4">
                {result.doNow.map((item, index) => (
                  <div key={`why-${item.action}-${index}`} className="space-y-1">
                    <p className="text-sm font-semibold">
                      {index + 1}. {item.goal.trim() || item.action}
                    </p>
                    {item.reason.trim() !== "" ? (
                      <MarkdownContent content={item.reason} listen={false} className="text-sm text-muted-foreground" />
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {result.timeContext.trim() !== "" ? (
        <ResultCallout icon={Clock} title="Time check" tone="info">
          {result.timeContext.trim()}
        </ResultCallout>
      ) : null}
      {result.avoid.length > 0 ? (
        <ResultCallout icon={Ban} title="Avoid right now" tone="warn">
          <div className="flex flex-wrap gap-1.5">
            {result.avoid.map((item, index) => (
              <Badge key={`${item}-${index}`} variant="secondary">
                {item}
              </Badge>
            ))}
          </div>
        </ResultCallout>
      ) : null}
      {result.nextCheckpoint.trim() !== "" ? (
        <ResultCallout icon={Flag} title="Next checkpoint" tone="success">
          {result.nextCheckpoint.trim()}
        </ResultCallout>
      ) : null}
    </div>
  );
}

function ActionRow({ item, index, onToggle }: { item: NextAction; index: number; onToggle: () => void }) {
  const label = `${index + 1}. ${item.action}`;
  return (
    <label className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-muted/50">
      <input
        type="checkbox"
        className="peer sr-only"
        checked={item.done}
        onChange={onToggle}
        aria-label={label}
      />
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded border",
          item.done ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background",
          "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
        )}
      >
        {item.done ? <Check className="size-4" /> : null}
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <span className={cn("block text-sm font-semibold", item.done && "text-muted-foreground line-through")}>{label}</span>
        {index === 0 && !item.done ? <span className="block text-xs text-primary">Start here</span> : null}
        {item.minutes !== null ? (
          <Badge variant="outline" className="gap-1">
            <Clock className="size-3" />
            {item.minutes} min
          </Badge>
        ) : null}
      </span>
    </label>
  );
}

function formatGeneratedAt(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** The plan as Markdown: time check, actions, what to avoid, and checkpoint. */
function planAsMarkdown(result: WhatToDoNowResult): string {
  const lines = ["# Next actions"];
  if (result.generatedAt) lines.push("", `Generated: ${formatGeneratedAt(result.generatedAt)}`);
  if (result.timeContext.trim() !== "") lines.push("", `Time check: ${result.timeContext.trim()}`);
  lines.push("", "## Do now");
  result.doNow.forEach((item, index) => {
    const minutes = item.minutes !== null ? ` (${item.minutes} min)` : "";
    lines.push(`${index + 1}. ${item.done ? "[x]" : "[ ]"} ${item.action}${minutes}`);
  });
  if (result.avoid.length > 0) lines.push("", "## Avoid right now", ...result.avoid.map((item) => `- ${item}`));
  if (result.nextCheckpoint.trim() !== "") lines.push("", "## Next checkpoint", result.nextCheckpoint.trim());
  return lines.join("\n");
}

function copyPlan(result: WhatToDoNowResult) {
  navigator.clipboard
    .writeText(planAsMarkdown(result))
    .then(() => toast.success("Copied next actions"))
    .catch(() => toast.error("Could not copy. Select the text and copy it instead."));
}
