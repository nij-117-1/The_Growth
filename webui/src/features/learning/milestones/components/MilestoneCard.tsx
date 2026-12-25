// src/features/learning/milestones/components/MilestoneCard.tsx
/**
 * One milestone on the ladder: its "can do" statement, how it is verified, its status, the evidence,
 * and the actions. Marking achieved asks for a confirm that names the milestone, and Undo is always
 * one click away on an achieved one.
 */
"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Circle, Link2, MoreHorizontal, PlayCircle, Trash2, Undo2, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  LIMITS,
  STATUS_LABELS,
  VERIFICATION_LABELS,
  type EvidenceDraft,
  type Milestone,
  type MilestoneStatus,
  type TreeOption,
} from "../types";
import { describeLink } from "../lib/tree-link";
import { ConfirmDialog, Field } from "./bits";
import { EvidenceSection } from "./EvidenceSection";

interface MilestoneCardProps {
  milestone: Milestone;
  index: number;
  total: number;
  trees: readonly TreeOption[];
  busy: boolean;
  /** The first unachieved milestone on the ladder: the one to work on now. */
  isNext: boolean;
  onStatus: (status: MilestoneStatus, reflection?: string) => void;
  onMove: (direction: -1 | 1) => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddEvidence: (draft: EvidenceDraft) => Promise<string | null>;
  onRemoveEvidence: (evidenceId: string) => void;
}

const STATUS_ICON = { not_started: Circle, working: PlayCircle, achieved: CheckCircle2 } as const;

export function MilestoneCard({ milestone, index, total, trees, busy, isNext, onStatus, onMove, onEdit, onDelete, onAddEvidence, onRemoveEvidence }: MilestoneCardProps) {
  const [confirming, setConfirming] = useState<"achieve" | "delete" | null>(null);
  // Kept after a cancel or a failed save, so the words are not lost.
  const [reflection, setReflection] = useState("");
  const Icon = STATUS_ICON[milestone.status];
  const done = milestone.status === "achieved";
  const link = describeLink(milestone, trees);
  const evidenceCount = milestone.evidence.length;

  return (
    <Card className={cn(done && "border-success/40", isNext && "border-primary/60")}>
      <CardContent className="space-y-3 p-4 max-md:px-3 max-md:py-0">
        <div className="flex items-start gap-3">
          <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", done ? "text-success" : "text-muted-foreground")} aria-hidden />
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-base font-semibold leading-snug max-md:[overflow-wrap:anywhere]">
              <span className="text-muted-foreground">{index + 1}. </span>
              {milestone.title}
            </h3>
            <p className="text-sm">{milestone.criterion}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {isNext ? <Badge>Next up</Badge> : null}
              <Badge variant={done ? "default" : "secondary"}>{STATUS_LABELS[milestone.status]}</Badge>
              <Badge variant="outline">{VERIFICATION_LABELS[milestone.verification]}</Badge>
              {milestone.skill ? <span className="text-xs text-muted-foreground">{milestone.skill}</span> : null}
              {done && milestone.achievedAt ? <span className="text-xs text-muted-foreground">Achieved {milestone.achievedAt.slice(0, 10)}</span> : null}
            </div>
            {link ? (
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Link2 className="h-3.5 w-3.5" aria-hidden />
                {link.broken
                  ? "The linked skill tree or skill no longer exists."
                  : `Skill tree: ${link.topic}${link.skill ? ` · ${link.skill}` : ""}`}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-md:[&>button]:h-auto max-md:[&>button]:flex-1 max-md:[&>button]:basis-0 max-md:[&>button]:whitespace-normal">
          {milestone.status === "not_started" ? (
            <Button type="button" variant="secondary" className="min-h-11 md:min-h-8" disabled={busy} onClick={() => onStatus("working")}>
              Start working on it
            </Button>
          ) : null}
          {milestone.status !== "achieved" ? (
            <Button type="button" className="min-h-11 md:min-h-8" disabled={busy} onClick={() => setConfirming("achieve")}>
              Mark achieved
            </Button>
          ) : (
            <Button type="button" variant="outline" className="min-h-11 md:min-h-8" disabled={busy} onClick={() => onStatus("working")}>
              <Undo2 className="mr-1.5 h-4 w-4" aria-hidden />
              Undo achieved
            </Button>
          )}
          {milestone.status === "working" ? (
            <Button type="button" variant="ghost" className="min-h-11 md:min-h-8" disabled={busy} onClick={() => onStatus("not_started")}>
              Pause
            </Button>
          ) : null}
          <div className="ml-auto flex items-center max-md:hidden">
            <Button type="button" variant="ghost" size="icon" className="h-11 sm:h-11 w-11 md:h-8 md:w-8" aria-label={`Move ${milestone.title} up`} disabled={busy || index === 0} onClick={() => onMove(-1)}>
              <ArrowUp className="h-4 w-4" aria-hidden />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-11 sm:h-11 w-11 md:h-8 md:w-8" aria-label={`Move ${milestone.title} down`} disabled={busy || index === total - 1} onClick={() => onMove(1)}>
              <ArrowDown className="h-4 w-4" aria-hidden />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-11 sm:h-11 w-11 md:h-8 md:w-8" aria-label={`Edit ${milestone.title}`} disabled={busy} onClick={onEdit}>
              <Pencil className="h-4 w-4" aria-hidden />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-11 sm:h-11 w-11 md:h-8 md:w-8" aria-label={`Delete ${milestone.title}`} disabled={busy} onClick={() => setConfirming("delete")}>
              <Trash2 className="h-4 w-4" aria-hidden />
            </Button>
          </div>
          {/* Phones: reorder, edit and delete live in one menu, so the status actions stand out. */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="icon" className="size-11! flex-none! md:hidden" aria-label={`More actions for ${milestone.title}`} disabled={busy}>
                <MoreHorizontal className="h-4 w-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem className="min-h-11" disabled={index === 0} onSelect={() => onMove(-1)}>
                <ArrowUp aria-hidden /> Move up
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-11" disabled={index === total - 1} onSelect={() => onMove(1)}>
                <ArrowDown aria-hidden /> Move down
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-11" onSelect={onEdit}>
                <Pencil aria-hidden /> Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="min-h-11" variant="destructive" onSelect={() => setConfirming("delete")}>
                <Trash2 aria-hidden /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <details className="group rounded-md border border-border bg-muted/30">
          <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9">
            Evidence ({evidenceCount})
            {milestone.verification === "coach" ? <span className="ml-2 text-xs font-normal text-muted-foreground">Check it yourself, for example on video</span> : null}
          </summary>
          <div className="p-3 pt-1">
            <EvidenceSection milestone={milestone} disabled={busy} onAdd={onAddEvidence} onRemove={onRemoveEvidence} />
          </div>
        </details>

        <ConfirmDialog
          open={confirming === "achieve"}
          onOpenChange={(open) => (open ? undefined : setConfirming(null))}
          title={`Mark “${milestone.title}” as achieved?`}
          description={
            <>
              {evidenceCount === 0 ? "You have not attached any evidence yet. You can still mark it achieved and add evidence later. " : ""}
              {milestone.verification === "coach" ? "No coach is needed: film yourself or compare with an instructional video first. " : ""}
              You can undo this at any time.
            </>
          }
          confirmLabel="Mark achieved"
          onConfirm={() => {
            setConfirming(null);
            onStatus("achieved", reflection);
          }}
        >
          <Field label="How did you show it? (optional)" htmlFor={`reflect-${milestone.id}`} hint="Saved as a reflection in your portfolio.">
            <Textarea
              id={`reflect-${milestone.id}`}
              rows={3}
              value={reflection}
              maxLength={LIMITS.evidenceText}
              disabled={evidenceCount >= LIMITS.maxEvidence}
              onChange={(e) => setReflection(e.target.value)}
            />
          </Field>
        </ConfirmDialog>
        <ConfirmDialog
          open={confirming === "delete"}
          onOpenChange={(open) => (open ? undefined : setConfirming(null))}
          title={`Delete “${milestone.title}”?`}
          description={`This removes the milestone and its ${evidenceCount} piece${evidenceCount === 1 ? "" : "s"} of evidence. It cannot be undone.`}
          confirmLabel="Delete milestone"
          destructive
          onConfirm={() => {
            setConfirming(null);
            onDelete();
          }}
        />
      </CardContent>
    </Card>
  );
}
