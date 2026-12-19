// src/features/learning/projects/components/pages/ProjectRecommenderPage.tsx
/**
 * Project list page. Shows the learner's saved projects as one card at a time
 * or as a list. "Generate new project" opens the generate page.
 */
"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { SavedProject } from "../../types";
import { useSavedProjects } from "../../hooks/useSavedProjects";
import { SavedProjectsBrowser } from "../SavedProjectsBrowser";

export function ProjectRecommenderPage({ initialSaved }: { initialSaved: SavedProject[] }) {
  const { saved, busy, error, run } = useSavedProjects(initialSaved);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Project Recommender</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Your saved projects. Edit them, add notes, or delete the ones you no longer want. Generate new ideas
            on their own page.
          </p>
        </div>
        <Link
          href="/learning/projects/generate"
          className={buttonVariants({ className: "h-11 w-full gap-2 sm:h-9 sm:w-auto sm:shrink-0" })}
        >
          <Plus className="h-4 w-4" aria-hidden />
          Generate new project
        </Link>
      </header>

      <section aria-labelledby="saved-projects-heading" className="space-y-3">
        <h2 id="saved-projects-heading" className="text-lg font-semibold">
          Current projects <span className="font-normal text-muted-foreground">({saved.length})</span>
        </h2>
        {error && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {saved.length > 0 && (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {saved.filter((p) => p.status === "done").length} done ·{" "}
            {saved.filter((p) => p.status === "in_progress").length} in progress ·{" "}
            {saved.filter((p) => p.status === "not_started").length} not started
          </p>
        )}
        <SavedProjectsBrowser projects={saved} run={run} busy={busy} />
      </section>
    </div>
  );
}
