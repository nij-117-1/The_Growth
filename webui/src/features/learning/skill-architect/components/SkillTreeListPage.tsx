// src/features/learning/skill-architect/components/SkillTreeListPage.tsx
/**
 * Client wrapper for the skill-tree library: header with create button, the
 * card grid, and the delete confirmation flow.
 */
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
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
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { Layers } from "lucide-react";
import type { SkillArchitectTreeSummary } from "../types";
import { deleteTreeAction } from "../actions/trees";
import { SkillTreeCard } from "./SkillTreeCard";

interface SkillTreeListPageProps {
  initialTrees: SkillArchitectTreeSummary[];
}

export function SkillTreeListPage({ initialTrees }: SkillTreeListPageProps) {
  const [trees, setTrees] = useState<SkillArchitectTreeSummary[]>(initialTrees);
  const [pendingDelete, setPendingDelete] = useState<SkillArchitectTreeSummary | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    setDeleteError(null);
    startDelete(async () => {
      try {
        await deleteTreeAction(pendingDelete.id);
        setTrees((current) => current.filter((tree) => tree.id !== pendingDelete.id));
      } catch (error) {
        setDeleteError(error instanceof Error ? error.message : "Failed to delete the skill tree.");
      } finally {
        setPendingDelete(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Know what to learn next: a topic broken into its core skills, level by level, with a way to prove each one.
        </p>
        <Button asChild className="h-11 sm:h-11 gap-2 md:h-8 max-md:h-11 max-md:w-full">
          <Link href="/learning/skill-architect/new">
            <span className="text-lg leading-none">+</span>
            New skill tree
          </Link>
        </Button>
      </div>

      {deleteError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {deleteError}
        </p>
      )}

      {trees.length === 0 ? (
        <div className="space-y-4">
          <EmptyResult
            icon={Layers}
            title="No skill trees yet"
            description="Create your first skill tree for any topic, such as Docker, React, or Public Speaking, to see the level-by-level breakdown."
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {trees.map((tree) => (
            <SkillTreeCard key={tree.id} tree={tree} onDelete={setPendingDelete} />
          ))}
        </div>
      )}

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this skill tree?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{pendingDelete?.topic}&rdquo; and its generated skill levels will
              be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="max-md:h-11" disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive", className: "max-md:h-11" })}
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
