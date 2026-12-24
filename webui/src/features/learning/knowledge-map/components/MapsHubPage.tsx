"use client";

/**
 * One page for the two ways to break a subject down: Knowledge Maps (free-form branches you grow
 * from what you know) and Skill Trees (a level-by-level progression of root skills).
 */
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import { SkillTreeListPage } from "@/features/learning/skill-architect/components/SkillTreeListPage";
import type { SkillArchitectTreeSummary } from "@/features/learning/skill-architect/types";
import { KnowledgeMapListPage } from "./KnowledgeMapListPage";

type Maps = Parameters<typeof KnowledgeMapListPage>[0]["initialMaps"];

interface MapsHubPageProps {
  maps: Maps;
  trees: SkillArchitectTreeSummary[];
}

export function MapsHubPage({ maps, trees }: MapsHubPageProps) {
  return (
    <ToolTabsHub
      basePath="/learning/knowledge-map"
      tabs={[
        {
          value: "maps",
          label: "Knowledge Maps",
          content: (
            <div className="mx-auto w-full max-w-5xl space-y-4">
              <p className="text-sm text-muted-foreground">
                See what you already know about a topic, and where it runs out. Write it in your own words and the map grows from it.
              </p>
              <KnowledgeMapListPage initialMaps={maps} />
            </div>
          ),
        },
        {
          value: "skills",
          label: "Skill Trees",
          content: (
            <div className="mx-auto w-full max-w-5xl">
              <SkillTreeListPage initialTrees={trees} />
            </div>
          ),
        },
      ]}
    />
  );
}
