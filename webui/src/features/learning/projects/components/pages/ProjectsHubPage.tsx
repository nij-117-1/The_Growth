"use client";

/**
 * One Projects page. My projects and Generate share one saved list, so saving an idea on the
 * Generate tab shows up under My projects straight away.
 */
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import type { SavedProject } from "../../types";
import { useSavedProjects } from "../../hooks/useSavedProjects";
import { ProjectGeneratorPanel } from "../ProjectGeneratorPanel";
import { SavedProjectsBrowser } from "../SavedProjectsBrowser";

function ErrorNote({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
      {error}
    </p>
  );
}

export function ProjectsHubPage({ initialSaved }: { initialSaved: SavedProject[] }) {
  const { saved, savedKeys, busy, error, run } = useSavedProjects(initialSaved);

  return (
    <ToolTabsHub
      basePath="/learning/projects"
      tabs={[
        {
          value: "mine",
          label: `My Projects (${saved.length})`,
          content: (
            <div className="mx-auto w-full max-w-7xl space-y-4">
              <p className="max-w-2xl text-sm text-muted-foreground">
                Your saved projects. Edit them, add notes, or delete the ones you no longer want. Use the Generate tab for
                new ideas.
              </p>
              <ErrorNote error={error} />
              {saved.length > 0 && (
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {saved.filter((p) => p.status === "done").length} done ·{" "}
                  {saved.filter((p) => p.status === "in_progress").length} in progress ·{" "}
                  {saved.filter((p) => p.status === "not_started").length} not started
                </p>
              )}
              <SavedProjectsBrowser projects={saved} run={run} busy={busy} />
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
      ]}
    />
  );
}
