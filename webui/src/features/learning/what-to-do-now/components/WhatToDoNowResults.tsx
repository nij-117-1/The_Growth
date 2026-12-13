// src/features/learning/what-to-do-now/components/WhatToDoNowResults.tsx
/** The result: a checklist of next actions, then the time check, things to avoid, and the checkpoint. */
"use client";

import { useState } from "react";
import { Ban, Check, ChevronDown, ChevronUp, Clock, Compass, Copy, Flag, Lightbulb, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { NextAction, WhatToDoNowResult } from "../types";

export function WhatToDoNowResults({
  result,
  onToggle,
}: {
  result: WhatToDoNowResult | null;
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
          <p className="text-sm text-muted-foreground">Start a new plan to tell it your goals and time.</p>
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
              className="h-auto justify-between px-0 hover:bg-transparent"
              aria-expanded={whyOpen}
              onClick={() => setWhyOpen((open) => !open)}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Lightbulb className="size-4" />
                Why these steps
              </span>
              {whyOpen ? <ChevronUp /> : <ChevronDown />}
            </Button>
            {whyOpen ? (
              <div className="space-y-4">
                {result.doNow.map((item, index) => (
                  <div key={`why-${item.action}-${index}`} className="space-y-1">
                    <p className="text-sm font-semibold">
                      {index + 1}. {item.goal.trim() || item.action}
                    </p>
                    {item.reason.trim() !== "" ? <p className="text-sm text-muted-foreground">{item.reason}</p> : null}
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {result.timeContext.trim() !== "" ? (
        <Callout icon={Clock} title="Time check" className="border-sky-300 bg-sky-50 dark:bg-sky-950/30">
          {result.timeContext.trim()}
        </Callout>
      ) : null}
      {result.avoid.length > 0 ? (
        <Callout icon={Ban} title="Avoid right now" className="border-rose-300 bg-rose-50 dark:bg-rose-950/30">
          <div className="flex flex-wrap gap-1.5">
            {result.avoid.map((item, index) => (
              <Badge key={`${item}-${index}`} variant="secondary">
                {item}
              </Badge>
            ))}
          </div>
        </Callout>
      ) : null}
      {result.nextCheckpoint.trim() !== "" ? (
        <Callout icon={Flag} title="Next checkpoint" className="border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30">
          {result.nextCheckpoint.trim()}
        </Callout>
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

function Callout({
  icon: Icon,
  title,
  className,
  children,
}: {
  icon: typeof Clock;
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="size-4" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-sm">{children}</CardContent>
    </Card>
  );
}

function copyPlan(result: WhatToDoNowResult) {
  const lines = result.doNow.map((item, index) => `${index + 1}. ${item.action}${item.minutes !== null ? ` (${item.minutes} min)` : ""}`);
  if (result.nextCheckpoint.trim() !== "") lines.push("", `Checkpoint: ${result.nextCheckpoint.trim()}`);
  navigator.clipboard
    .writeText(lines.join("\n"))
    .then(() => toast.success("Copied next actions"))
    .catch(() => toast.error("Could not copy. Select the text and copy it instead."));
}
