import type { Metadata } from "next";
import { TasksPage } from "@/features/tools/tasks/components/TasksPage";

export const metadata: Metadata = {
  title: "Tasks",
  description: "One calm list so nothing slips: capture a task in seconds, plan your day, and finish it.",
};

export default function TasksRoutePage() {
  // TasksPage sets the page title from the open list, so the header, sidebar, and title agree.
  return (
    <div className="w-full">
      <TasksPage />
    </div>
  );
}
