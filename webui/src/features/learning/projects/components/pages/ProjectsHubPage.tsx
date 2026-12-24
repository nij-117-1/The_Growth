"use client";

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
                Pick something to build and track it to done. Need ideas? Use Generate for a few to choose from, or
                Blueprint for one detailed spec.
              </p>
              <ErrorNote error={error} />
              {saved.length > 0 && (
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {saved.filter((p) => p.status === "done").length} done ·{" "}
                  {saved.filter((p) => p.status === "in_progress").length} in progress ·{" "}
                  {saved.filter((p) => p.status === "not_started").length} not started
                </p>
              )}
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
