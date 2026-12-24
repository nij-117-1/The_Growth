// src/features/learning/challenges/components/KeptChallenges.tsx
/**
 * The Kept tab: every challenge the learner ticked, in one list. Each one can be marked done,
 * with an optional time spent. The whole list copies or downloads as Markdown.
 */
"use client";

import { useId } from "react";
import { Bookmark, Check, Clock, Copy, Download, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { MAX_MINUTES_SPENT, toMinutesSpent } from "../lib/kept";
import { copyText, downloadMarkdown, keptFileName, keptToMarkdown, type KeptEntry } from "../lib/export";
import type { Challenge, ChallengeLevel, ChallengeType } from "../types";

export function KeptChallenges({
  challenges,
  topic,
  challengeType,
  skillLevel,
  onUpdate,
  onToggleKept,
}: {
  challenges: Challenge[];
  topic: string;
  challengeType: ChallengeType;
  skillLevel: ChallengeLevel;
  onUpdate: (index: number, patch: Partial<Pick<Challenge, "done" | "minutesSpent">>) => void;
  onToggleKept: (index: number) => void;
}) {
  const entries: KeptEntry[] = challenges.flatMap((challenge, index) => (challenge.kept ? [{ challenge, index }] : []));

  if (entries.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
          <Bookmark className="size-5 text-muted-foreground" />
          <h2 className="font-semibold">Nothing kept yet</h2>
          <p className="max-w-xs text-sm text-muted-foreground">
            Tick a challenge on the All challenges tab, for example &ldquo;Build a list filter&rdquo;, and it appears here.
          </p>
        </CardContent>
      </Card>
    );
  }

  const done = entries.filter(({ challenge }) => challenge.done).length;
  const minutes = entries.reduce((sum, { challenge }) => sum + (challenge.minutesSpent ?? 0), 0);
  const markdown = () => keptToMarkdown(entries, { topic, challengeType, skillLevel });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p role="status" className="text-sm font-medium">
          {done} of {entries.length} done
          {minutes > 0 ? <span className="font-normal text-muted-foreground"> · {minutes} min spent</span> : null}
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Kept challenge actions">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 sm:h-11 md:h-7"
            onClick={() => copyText(markdown(), "Copied kept challenges")}
          >
            <Copy />
            Copy Markdown
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 sm:h-11 md:h-7"
            onClick={() => downloadMarkdown(keptFileName(topic), markdown())}
          >
            <Download />
            Download .md
          </Button>
        </div>
      </div>

      <ol className="space-y-3">
        {entries.map(({ challenge, index }, position) => (
          <KeptItem
            key={`${challenge.title}-${index}`}
            challenge={challenge}
            position={position + 1}
            onUpdate={(patch) => onUpdate(index, patch)}
            onRemove={() => onToggleKept(index)}
          />
        ))}
      </ol>
    </div>
  );
}

function KeptItem({
  challenge,
  position,
  onUpdate,
  onRemove,
}: {
  challenge: Challenge;
  position: number;
  onUpdate: (patch: Partial<Pick<Challenge, "done" | "minutesSpent">>) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const name = challenge.title.trim() || "challenge";
  const prompt = challenge.prompt.trim();

  return (
    <li>
      <Card className={cn("gap-3", challenge.done && "bg-muted/40")}>
        <CardContent className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 text-base font-semibold">
              <span className="text-muted-foreground">{position}. </span>
              {challenge.title.trim() || "Untitled challenge"}
            </h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-11 sm:h-11 shrink-0 md:h-7 max-md:min-w-11"
              onClick={onRemove}
              aria-label={`Remove ${name} from kept`}
            >
              <Minus />
              <span className="max-md:sr-only">Remove</span>
            </Button>
          </div>

          {challenge.estimatedMinutes !== null ? (
            <Badge variant="secondary" className="gap-1">
              <Clock className="size-3" />
              About {challenge.estimatedMinutes} min
            </Badge>
          ) : null}

          {prompt !== "" ? (
            <div className="text-sm">
              <MarkdownContent content={prompt} listen={false} />
            </div>
          ) : null}
          {challenge.feedback ? (
            <p className="text-sm text-muted-foreground">
              Last answer check: {challenge.feedback.passed ? "passed" : "not there yet"}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-end sm:gap-6">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="size-5 accent-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                checked={challenge.done}
                onChange={(event) => onUpdate({ done: event.target.checked })}
              />
              {challenge.done ? <Check className="size-4 text-primary" aria-hidden /> : null}
              Done
            </label>
            <MinutesField
              id={`${id}-minutes`}
              value={challenge.minutesSpent}
              onChange={(minutesSpent) => onUpdate({ minutesSpent })}
            />
          </div>
        </CardContent>
      </Card>
    </li>
  );
}

function MinutesField({ id, value, onChange }: { id: string; value: number | null; onChange: (minutes: number | null) => void }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>Time spent (minutes, optional)</Label>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={MAX_MINUTES_SPENT}
        step={1}
        className="h-11 sm:h-11 w-40 md:h-8"
        placeholder="e.g. 25"
        value={value ?? ""}
        onChange={(event) => {
          const raw = event.target.value;
          // An empty field clears the value. Anything that is not a number is ignored.
          if (raw.trim() === "") return onChange(null);
          const parsed = toMinutesSpent(raw);
          if (parsed !== null) onChange(parsed);
        }}
      />
    </div>
  );
}
