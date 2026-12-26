// src/features/learning/skill-architect/components/results/SkillArchitectResult.tsx
/**
 * Renders the Skill Architect output as a stack of level cards. Each level is
 * its own box (root skills, how it works, proof of mastery, unlock condition)
 * with collapsible dropdown sections. Core philosophy, bottleneck, and
 * navigation are shown as callouts.
 */
"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "@/features/learning/explainer/components/ResultCallout";
import {
  BookOpen,
  Compass,
  Lightbulb,
  ListChecks,
  Unlock,
} from "lucide-react";
import type { SkillArchitectResponse, SkillTreeLevel } from "../../types";
import { levelProgress } from "../../lib/progress";

function LevelCard({
  level,
  index,
  open,
  current,
  progress,
}: {
  level: SkillTreeLevel;
  index: number;
  /** Starts with "How it works" expanded. */
  open: boolean;
  /** This is the level the learner is on now. */
  current: boolean;
  /** Done and total root skills in this level, when the caller knows the learner's progress. */
  progress?: { done: number; total: number };
}) {
  return (
    <Card className={current ? "border-primary/50" : undefined} id={`skill-level-${index + 1}`}>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {index + 1}
          </span>
          <span className="min-w-0 flex-1 break-words">{level.level_name}</span>
          {current && <Badge variant="default">You are here</Badge>}
          {progress && (
            <Badge variant="outline" className="tabular-nums">
              {progress.done}/{progress.total} done
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Root skills are listed and edited in SkillProgressPanel only, so they are not repeated here. */}
        <Accordion type="multiple" defaultValue={open ? ["how-it-works"] : []} className="w-full">
          {level.how_it_works.trim() && (
            <AccordionItem value="how-it-works">
              <AccordionTrigger className="text-base max-md:min-h-11 max-md:items-center">
                <span className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-primary" />
                  How it works
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <MarkdownContent content={level.how_it_works.trim()} />
              </AccordionContent>
            </AccordionItem>
          )}

          {level.proof_of_mastery.trim() && (
            <AccordionItem value="proof-of-mastery">
              <AccordionTrigger className="text-base max-md:min-h-11 max-md:items-center">
                <span className="flex items-center gap-2">
                  <ListChecks className="h-4 w-4 text-primary" />
                  Proof of mastery
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <MarkdownContent content={level.proof_of_mastery.trim()} />
              </AccordionContent>
            </AccordionItem>
          )}

          {level.unlock_condition.trim() && (
            <AccordionItem value="unlock-condition">
              <AccordionTrigger className="text-base max-md:min-h-11 max-md:items-center">
                <span className="flex items-center gap-2">
                  <Unlock className="h-4 w-4 text-primary" />
                  Unlock condition
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <MarkdownContent content={level.unlock_condition.trim()} />
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      </CardContent>
    </Card>
  );
}

export function SkillArchitectResult({
  result,
  completed,
  openLevel = 0,
}: {
  result: SkillArchitectResponse;
  /** Finished root skill ids. With it, each level shows its done count. */
  completed?: string[];
  /** The level whose explanation starts open. */
  openLevel?: number;
}) {
  return (
    <div className="space-y-4">
      {result.core_philosophy.trim() && (
        <ResultCallout icon={BookOpen} title="Core Philosophy" tone="info">
          <MarkdownContent content={result.core_philosophy.trim()} />
        </ResultCallout>
      )}

      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Level guide</h2>
          <p className="text-xs text-muted-foreground">
            Read the level you are on first. AI-generated: check anything important against a trusted source.
          </p>
        </div>
        {result.skill_tree_levels.length === 0 ? (
          <p className="text-sm text-muted-foreground">No skill tree levels returned.</p>
        ) : (
          result.skill_tree_levels.map((level, index) => (
            <LevelCard
              key={`${level.level_name}-${index}`}
              level={level}
              index={index}
              open={index === openLevel}
              current={index === openLevel && openLevel >= 0}
              progress={completed ? levelProgress(level, completed) : undefined}
            />
          ))
        )}
      </div>

      {result.critical_bottleneck.trim() && (
        <ResultCallout icon={Compass} title="Critical Bottleneck" tone="warn">
          <MarkdownContent content={result.critical_bottleneck.trim()} />
        </ResultCallout>
      )}

      {result.strategic_navigation.trim() && (
        <ResultCallout icon={Lightbulb} title="Strategic Navigation" tone="success">
          <MarkdownContent content={result.strategic_navigation.trim()} />
        </ResultCallout>
      )}
    </div>
  );
}
