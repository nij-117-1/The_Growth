"use client";

/** One Tasks page: your saved task list, and the Task Guide that gives mentor feedback with new tasks. */
import { Compass, ListChecks } from "lucide-react";
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import { GuideTaskPage } from "@/features/learning/guides/components/pages/GuideTaskPage";
import { LearningTaskListPage } from "./LearningTaskListPage";

export function TasksHubPage() {
  return (
    <ToolTabsHub
      basePath="/learn/tasks"
      title="Learning Tasks"
      tabs={[
        {
          value: "mine",
          label: "My Tasks",
          icon: ListChecks,
          description: "Learn by doing: the practical tasks that move you toward your goal.",
          content: <LearningTaskListPage />,
        },
        {
          value: "guide",
          label: "Task Guide",
          icon: Compass,
          description: "Get mentor feedback and your next tasks. Nothing reaches My Tasks unless you add it.",
          content: <GuideTaskPage />,
        },
      ]}
    />
  );
}
