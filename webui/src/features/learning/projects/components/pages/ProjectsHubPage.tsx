"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: My Projects opens with a progress bar and a "Next up" line, so the person sees how far they have got and what to pick up; the Generate empty state offers topics to tap; saving an idea links to My Projects.

/**
 * One Projects page. My projects and Generate share one saved list, so saving an idea on the
 * Generate tab shows up under My projects straight away. Blueprint is a separate guided tool
 * (its own form and result) shown as a third tab; its result can be saved to the same list.
 */
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import { ProjectBlueprintPage } from "@/features/learning/guides/components/pages/ProjectBlueprintPage";
import type { SavedProject } from "../../types";
import { saveProjectsAction } from "../../actions/saved";
import { useSavedProjects } from "../../hooks/useSavedProjects";
import { ProjectGeneratorPanel } from "../ProjectGeneratorPanel";
import { SavedProjectsBrowser } from "../SavedProjectsBrowser";
import { ErrorNote } from "../ErrorNote";
import { nextUpProject, projectProgress } from "../../lib/progress";

/** Done share as a bar, the counts in words, and the project to pick up next. */
function ProgressSummary({ projects }: { projects: SavedProject[] }) {
  const progress = projectProgress(projects);
  const next = nextUpProject(projects);
  return (
    <section aria-label="Progress" className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-medium">
          {progress.done} of {progress.total} done
        </p>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {progress.inProgress} in progress · {progress.notStarted} not started
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Projects done"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-valuetext={`${progress.done} of ${progress.total} done`}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${progress.percent}%` }} />
      </div>
      {next ? (
        <p className="text-sm">
          <span className="text-muted-foreground">{next.status === "in_progress" ? "Keep going: " : "Next up: "}</span>
          <span className="break-words font-medium">{next.title}</span>
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">Everything here is done. Generate a new idea to start again.</p>
      )}
    </section>
  );
}

export function ProjectsHubPage({ initialSaved }: { initialSaved: SavedProject[] }) {
  const { saved, savedKeys, busy, error, run } = useSavedProjects(initialSaved);

  return (
    <ToolTabsHub
      basePath="/work/projects"
      tabs={[
        {
          value: "mine",
          label: `My Projects (${saved.length})`,
          content: (
            <div className="mx-auto w-full max-w-7xl space-y-4">
              <p className="max-w-2xl text-sm text-muted-foreground">
                Pick something to build and track it to done. Need ideas? Use Generate for a few to choose from, or
                Blueprint for one detailed spec.
              </p>
              <ErrorNote error={error} />
              {saved.length > 0 && <ProgressSummary projects={saved} />}
              <SavedProjectsBrowser projects={saved} run={run} busy={busy} error={error} />
            </div>
          ),
        },
        {
          value: "generate",
          label: "Generate",
          content: (
            <div className="mx-auto w-full max-w-7xl space-y-4">
              <p className="max-w-2xl text-sm text-muted-foreground">
                Describe what you want to build. Ideas stay here until you press Save. Saved projects appear under My
                Projects.
              </p>
              <ErrorNote error={error} />
              <ProjectGeneratorPanel savedKeys={savedKeys} run={run} saving={busy} />
            </div>
          ),
        },
        {
          value: "blueprint",
          label: "Blueprint",
          // The tab label already names the tool, so the page's own h1 is hidden here. It stays
          // readable to screen readers (sr-only). The shared page has no embed prop.
          content: (
            <div className="[&_h1]:sr-only">
              <ErrorNote error={error} />
              <ProjectBlueprintPage
                savedKeys={savedKeys}
                saving={busy}
                onSave={(project) => run(() => saveProjectsAction({ projects: [project] }))}
              />
            </div>
          ),
        },
      ]}
    />
  );
}
