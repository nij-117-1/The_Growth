import type { Metadata } from "next";
import { TasksFrame } from "@/features/tasks/tasks-app/components/TasksFrame";
import { TasksPage } from "@/features/tools/tasks/components/TasksPage";

export const metadata: Metadata = {
  title: "Tasks | Tasks",
  description: "One calm list so nothing slips: capture a task in seconds, plan your day, and finish it.",
};

export default function TasksRoutePage() {
  // TasksPage sets the page title from the open list, so the header, sidebar, and title agree.
  // It replaces the app-name title from SetPageTitle here on purpose.
  return (
    <TasksFrame mode="tasks" description={metadata.description ?? ""}>
      <div className="w-full">
        <TasksPage />
      </div>
    </TasksFrame>
  );
}
