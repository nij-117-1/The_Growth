"use client";

/** One Tasks page: your saved task list, and the Task Guide that gives mentor feedback with new tasks. */
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import { GuideTaskPage } from "@/features/learning/guides/components/pages/GuideTaskPage";
import { LearningTaskListPage } from "./LearningTaskListPage";

export function TasksHubPage() {
  return (
    <ToolTabsHub
      basePath="/learning/tasks"
      tabs={[
        { value: "mine", label: "My Tasks", content: <LearningTaskListPage /> },
        {
          value: "guide",
          label: "Task Guide",
          content: (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Task Guide gives mentor feedback on your progress with task ideas. Nothing reaches My Tasks unless you add it.
              </p>
              <GuideTaskPage />
            </div>
          ),
        },
      ]}
    />
  );
}
