// src/features/learning/projects/components/pages/ProjectGeneratePage.tsx
/**
 * "Generate new project" page. Form and results on one page. Ideas are not
 * saved until the user presses Save. Back returns to the project list.
 */
"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { SavedProject } from "../../types";
import { useSavedProjects } from "../../hooks/useSavedProjects";
import { ProjectGeneratorPanel } from "../ProjectGeneratorPanel";

export function ProjectGeneratePage({ initialSaved }: { initialSaved: SavedProject[] }) {
  const { saved, savedKeys, busy, error, run } = useSavedProjects(initialSaved);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="space-y-2">
        <Link
          href="/learning/projects"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-3 h-11 gap-2 sm:h-8" })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to projects
        </Link>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Generate new project</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Describe what you want to build. Ideas stay here until you press Save. Saved projects appear on the
          project list.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <ProjectGeneratorPanel savedKeys={savedKeys} run={run} saving={busy} />
    </div>
  );
}
