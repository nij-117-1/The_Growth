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

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the page uses the shared titled tab header
// (title and the active tab's description on the left, switcher on the right) instead of a sticky tab
// bar, which covered the description on desktop. Map cards show progress (yours and to explore), and
// the empty state shows a worked example with three steps.
export function MapsHubPage({ maps, trees }: MapsHubPageProps) {
  return (
    <ToolTabsHub
      basePath="/learn/knowledge-map"
      title="Maps & Skills"
      tabs={[
        {
          value: "maps",
          label: "Knowledge Maps",
          description: "See what you already know about a topic, and where it runs out. Write it in your own words and the map grows from it.",
          content: (
            <div className="mx-auto w-full max-w-5xl">
              <KnowledgeMapListPage initialMaps={maps} />
            </div>
          ),
        },
        {
          value: "skills",
          label: "Skill Trees",
          description: "Break a domain into a level-by-level progression of root skills.",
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
