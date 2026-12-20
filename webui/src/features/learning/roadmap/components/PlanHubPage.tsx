"use client";

/**
 * One Plan page. Roadmaps are the long view, Daily Plan is one day's schedule, and What To Do Now
 * picks a single next step for the time you have today.
 */
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import { DailyPlanPage } from "@/features/learning/guides/components/pages/DailyPlanPage";
import { WhatToDoNowPage } from "@/features/learning/what-to-do-now/components/WhatToDoNowPage";
import { RoadmapListPage } from "./RoadmapListPage";

type Roadmaps = Parameters<typeof RoadmapListPage>[0]["initialRoadmaps"];

export function PlanHubPage({ initialRoadmaps }: { initialRoadmaps: Roadmaps }) {
  return (
    <ToolTabsHub
      basePath="/learning/roadmap"
      tabs={[
        { value: "roadmaps", label: "Roadmaps", content: <div className="mx-auto w-full max-w-5xl"><RoadmapListPage initialRoadmaps={initialRoadmaps} /></div> },
        { value: "daily-plan", label: "Daily Plan", content: <DailyPlanPage /> },
        { value: "now", label: "What To Do Now", content: <WhatToDoNowPage /> },
      ]}
    />
  );
}
