// src/features/learning/skill-architect/components/SkillTreeDetailPage.tsx
/**
 * Detail view for a saved skill tree: header with topic + stats and delete,
 * followed by the level-by-level breakdown rendered as boxes with collapsible
 * sections.
 */
"use client";

import { useState, useTransition } from "react";
import { SkillProgressPanel } from "./SkillProgressPanel";
import { RegenerateTreeDialog } from "./RegenerateTreeDialog";
import { currentLevelIndex, treeProgress } from "../lib/progress";
import { treeToMarkdown } from "../lib/outline";
import { toast } from "sonner";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Copy, Trash2 } from "lucide-react";
import type { SkillArchitectTree } from "../types";
import { deleteTreeAction } from "../actions/trees";
import { SkillArchitectResult } from "./results/SkillArchitectResult";

interface SkillTreeDetailPageProps {
  initialTree: SkillArchitectTree;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the next skill can be marked done in one tap from "Next up", and the progress note sits right under it, above the level lists, so the main actions come first on a phone.
export function SkillTreeDetailPage({ initialTree }: SkillTreeDetailPageProps) {
  const router = useRouter();
  const [tree, setTree] = useState(initialTree);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, startDelete] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const levels = tree.response.skill_tree_levels ?? [];
  const rootSkillCount = levels.reduce(
    (total, level) => total + (level.root_skills?.length ?? 0),
    0
  );
  const progress = treeProgress(tree);

  const copyChecklist = async () => {
    try {
      await navigator.clipboard.writeText(treeToMarkdown(tree));
      toast.success("Checklist copied as Markdown.");
    } catch {
      toast.error("Could not copy. Your browser blocked the clipboard.");
    }
  };

  const handleDelete = () => {
    startDelete(async () => {
      try {
        await deleteTreeAction(tree.id);
        router.push("/learn/knowledge-map?tool=skills");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to delete the skill tree.");
        setConfirmDelete(false);
      }
    });
  };

  return (
    <div className="space-y-5">
      <Link
        href="/learn/knowledge-map?tool=skills"
        className="inline-flex min-h-11 items-center gap-1 rounded text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:min-h-8"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to skill trees
      </Link>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">{tree.topic}</h1>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">
                  {levels.length} level{levels.length === 1 ? "" : "s"}
                </Badge>
                <Badge variant="outline">
                  {rootSkillCount} root skill{rootSkillCount === 1 ? "" : "s"}
                </Badge>
                <Badge variant="outline">
                  {progress.done}/{progress.total} done
                </Badge>
                <Badge variant="outline">Updated {tree.updated_at.slice(0, 10)}</Badge>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:w-full max-md:grid-cols-1 min-[360px]:max-md:grid-cols-2">
              <Button variant="outline" size="sm" className="h-11 sm:h-11 gap-2 md:h-7 max-md:h-11" onClick={() => void copyChecklist()}>
                <Copy className="h-4 w-4" aria-hidden />
                Copy checklist
              </Button>
              <RegenerateTreeDialog tree={tree} onRegenerated={setTree} />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      {/*
        Desktop (lg and up): two columns. Left is "Your progress", the place to act, and it stays in view
        and scrolls inside itself. Right is the level guide, the place to read. Phone and tablet stack
        them in this same order, so the progress comes first.
      */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="min-w-0 lg:sticky lg:top-[calc(var(--navbar-height)+1rem)] lg:max-h-[calc(100dvh-var(--navbar-height)-2rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
          <SkillProgressPanel tree={tree} onChange={setTree} />
        </div>

        <div className="min-w-0">
          <SkillArchitectResult
            result={tree.response}
            completed={tree.completed_skills}
            openLevel={currentLevelIndex(levels, tree.completed_skills)}
          />
        </div>
      </div>

      <Card className="border-destructive/30">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <div className="space-y-0.5">
            <p className="text-sm font-medium">Delete this skill tree</p>
            <p className="text-xs text-muted-foreground">
              Removes the tree, its levels, and your progress on it. This cannot be undone.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-11 sm:h-11 gap-2 text-destructive md:h-7 max-md:h-11 max-md:w-full"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="h-4 w-4" />
            Delete skill tree
          </Button>
        </CardContent>
      </Card>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this skill tree?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{tree.topic}&rdquo; and its generated skill levels will be
              permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="max-md:h-11" disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive", className: "max-md:h-11" })}
              disabled={isDeleting}
              onClick={handleDelete}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
