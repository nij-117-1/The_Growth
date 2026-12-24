// src/features/learning/skill-architect/components/SkillTreeCard.tsx
/**
 * Card for a single skill tree on the list page: topic, level/root-skill
 * counts, last-updated date, and open/delete actions.
 */
"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowRight, Layers, Trash2 } from "lucide-react";
import type { SkillArchitectTreeSummary } from "../types";

interface SkillTreeCardProps {
  tree: SkillArchitectTreeSummary;
  onDelete: (tree: SkillArchitectTreeSummary) => void;
}

export function SkillTreeCard({ tree, onDelete }: SkillTreeCardProps) {
  return (
    <Card className="transition-all motion-safe:hover:-translate-y-0.5 hover:ring-primary/40">
      <CardContent className="flex h-full flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Layers className="h-5 w-5" />
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="size-11 md:size-7"
            aria-label={`Delete skill tree ${tree.topic}`}
            onClick={() => onDelete(tree)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-1">
          <h3 className="break-words font-semibold leading-snug">{tree.topic}</h3>
          <p className="text-xs text-muted-foreground">
            {tree.level_count} level{tree.level_count === 1 ? "" : "s"} ·{" "}
            {tree.root_skill_count} root skill{tree.root_skill_count === 1 ? "" : "s"}
          </p>
          <p className="text-xs font-medium">
            {tree.done_count ?? 0} of {tree.root_skill_count} done
          </p>
          <Progress
            value={tree.root_skill_count ? Math.round(((tree.done_count ?? 0) / tree.root_skill_count) * 100) : 0}
            aria-label={`Progress on ${tree.topic}`}
          />
        </div>

        <p className="mt-auto text-xs text-muted-foreground">
          Updated {tree.updated_at.slice(0, 10)}
        </p>

        <Link
          href={`/learning/skill-architect/${tree.id}`}
          className="mt-1 inline-flex min-h-11 items-center gap-1 rounded text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring md:min-h-8 max-md:min-h-11 max-md:justify-center max-md:border max-md:border-border"
        >
          Open skill tree
          <ArrowRight className="h-4 w-4" />
        </Link>
      </CardContent>
    </Card>
  );
}
