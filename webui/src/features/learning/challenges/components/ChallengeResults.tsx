// src/features/learning/challenges/components/ChallengeResults.tsx
/**
 * The Challenge Giver result: a checklist of challenges. Success criteria and
 * hints sit behind toggles, and hints show only when the learner opens them.
 */
"use client";

import { useId, useState } from "react";
import { Bookmark, Bug, Check, ChevronDown, ChevronUp, Circle, CircleCheck, Clock, Copy, Flame, Flag, Gauge, Hammer, Lightbulb, ListChecks, MessagesSquare, Puzzle, Sprout, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { ChallengeGiverState } from "../hooks/useChallengeGiver";
import { AnswerPanel } from "./AnswerPanel";
import { keptCount } from "../lib/kept";
import { copyText } from "../lib/export";
import { challengeLevelOptions, challengeTypeOptions } from "../options";
import type { Challenge, ChallengeLevel, ChallengeResult, ChallengeType } from "../types";

const TYPE_ICONS: Record<ChallengeType, LucideIcon> = {
  solve: Puzzle,
  build: Hammer,
  debug: Bug,
  explain: MessagesSquare,
};

const LEVEL_ICONS: Record<ChallengeLevel, LucideIcon> = {
  beginner: Sprout,
  intermediate: Gauge,
  advanced: Flame,
};

export function ChallengeResults({
  result,
  challengeType,
  skillLevel,
  onToggleKept,
  harder,
  giver,
}: {
  giver: ChallengeGiverState;
  result: ChallengeResult;
  challengeType: ChallengeType;
  skillLevel: ChallengeLevel;
  onToggleKept: (index: number) => void;
  /** Runs a new batch one level up from a passed check. `activeIndex` is the card that started it. */
  harder?: { activeIndex: number | null; error: string | null; pending: boolean; onRun: (index: number, level: ChallengeLevel) => void };
}) {
  const hasCoachNote = result.coachNote.trim() !== "";
  const kept = keptCount(result.challenges);
  const passed = result.challenges.filter((challenge) => challenge.feedback?.passed).length;
  const total = result.challenges.length;

  return (
    <div className="space-y-4">
      <p role="status" className="flex min-h-4 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {total > 0 ? (
          <>
            <span>
              {total} {total === 1 ? "challenge" : "challenges"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Bookmark className="size-3.5" aria-hidden />
              {kept} kept
            </span>
            <span className="inline-flex items-center gap-1">
              <Check className="size-3.5" aria-hidden />
              {passed} passed
            </span>
          </>
        ) : null}
      </p>

      {result.challenges.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <Flag className="size-5 text-muted-foreground" />
            <h2 className="font-semibold">No challenges returned</h2>
            <p className="text-sm text-muted-foreground">Change the topic or time, then try again.</p>
          </CardContent>
        </Card>
      ) : (
        result.challenges.map((challenge, index) => (
          <ChallengeCard
            key={`${challenge.title}-${index}`}
            challenge={challenge}
            challengeType={challenge.challengeType ?? challengeType}
            skillLevel={challenge.skillLevel ?? skillLevel}
            onToggle={() => onToggleKept(index)}
            answerPanel={
              <AnswerPanel
                challenge={challenge}
                index={index}
                giver={giver}
                skillLevel={challenge.skillLevel ?? skillLevel}
                harder={
                  harder
                    ? {
                        running: harder.pending && harder.activeIndex === index,
                        error: harder.activeIndex === index ? harder.error : null,
                        onRun: (level) => harder.onRun(index, level),
                      }
                    : undefined
                }
              />
            }
          />
        ))
      )}

      {hasCoachNote ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Lightbulb className="size-4" />
              Coach note
            </h2>
            <div className="text-sm">
              <MarkdownContent content={result.coachNote.trim()} listen={false} />
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 md:h-7" onClick={() => copyText(result.coachNote, "Copied coach note")}>
                <Copy />
                Copy
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function ChallengeCard({
  challenge,
  challengeType,
  skillLevel,
  onToggle,
  answerPanel,
}: {
  answerPanel: React.ReactNode;
  challenge: Challenge;
  challengeType: ChallengeType;
  skillLevel: ChallengeLevel;
  onToggle: () => void;
}) {
  const [criteriaOpen, setCriteriaOpen] = useState(false);
  const [hintsOpen, setHintsOpen] = useState(false);
  const name = challenge.title.trim() || "challenge";
  const prompt = challenge.prompt.trim();
  const copy = [challenge.title.trim(), prompt, ...challenge.successCriteria.map((item) => `- ${item}`)]
    .filter(Boolean)
    .join("\n");
  const TypeIcon = TYPE_ICONS[challengeType];
  const LevelIcon = LEVEL_ICONS[skillLevel];
  const typeLabel = challengeTypeOptions.find((option) => option.value === challengeType)?.label ?? challengeType;
  const levelLabel = challengeLevelOptions.find((option) => option.value === skillLevel)?.label ?? skillLevel;
  const selected = challenge.kept;

  return (
    <Card className={cn("gap-3", selected && "border-primary")}>
      <CardContent className="space-y-3 max-md:px-3">
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" className="peer sr-only" checked={selected} onChange={onToggle} aria-label={`Keep ${name}`} />
          <span aria-hidden="true" className="mt-0.5 shrink-0 text-muted-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 rounded-full">
            {selected ? <CircleCheck className="size-6 text-primary" /> : <Circle className="size-6" />}
          </span>
          <span className="min-w-0 flex-1 space-y-2">
            <span className="block text-base font-semibold">{challenge.title}</span>
            <span className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="gap-1">
                <TypeIcon className="size-3" />
                {typeLabel}
              </Badge>
              <Badge variant="outline" className="gap-1">
                <LevelIcon className="size-3" />
                {levelLabel}
              </Badge>
              {challenge.estimatedMinutes !== null ? (
                <Badge variant="secondary" className="gap-1">
                  <Clock className="size-3" />
                  About {challenge.estimatedMinutes} min
                </Badge>
              ) : null}
            </span>
          </span>
        </label>

        {prompt !== "" ? (
          <div className="text-sm">
            <MarkdownContent content={prompt} listen={false} />
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 md:h-7" onClick={() => copyText(copy, `Copied ${name}`)}>
            <Copy />
            Copy
          </Button>
        </div>

        {answerPanel}

        {challenge.successCriteria.length > 0 ? (
          <Disclosure
            title="Success criteria"
            summary={`${challenge.successCriteria.length} checks to confirm you are done`}
            icon={ListChecks}
            open={criteriaOpen}
            onToggle={() => setCriteriaOpen((open) => !open)}
          >
            <ul className="space-y-2">
              {challenge.successCriteria.map((item, index) => (
                <li key={`${item}-${index}`} className="flex gap-2 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <MarkdownContent content={item} listen={false} />
                  </div>
                </li>
              ))}
            </ul>
          </Disclosure>
        ) : null}

        {challenge.hints.length > 0 ? (
          <Disclosure
            title="Hints"
            summary="Open only when you are stuck"
            icon={Lightbulb}
            open={hintsOpen}
            onToggle={() => setHintsOpen((open) => !open)}
          >
            <ol className="space-y-2 pl-5">
              {challenge.hints.map((item, index) => (
                <li key={`${item}-${index}`} className="list-decimal text-sm">
                  <MarkdownContent content={item} listen={false} />
                </li>
              ))}
            </ol>
          </Disclosure>
        ) : null}
      </CardContent>
    </Card>
  );
}

function Disclosure({
  title,
  summary,
  icon: Icon,
  open,
  onToggle,
  children,
}: {
  title: string;
  summary: string;
  icon: LucideIcon;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  // The panel stays in the DOM (hidden when closed) so aria-controls always points at a real element.
  const id = useId();
  const panelId = `${id}-panel`;
  return (
    <div className="rounded-md border">
      <Button
        type="button"
        variant="ghost"
        className="h-auto min-h-11 w-full justify-between px-3 py-2"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="flex items-center gap-2 text-left">
          <Icon className="size-4" />
          <span>
            <span className="block text-sm font-semibold">{title}</span>
            <span className="block text-xs text-muted-foreground">{summary}</span>
          </span>
        </span>
        {open ? <ChevronUp /> : <ChevronDown />}
      </Button>
      <div id={panelId} hidden={!open} className="border-t p-3">
        {children}
      </div>
    </div>
  );
}


