import type { Metadata } from "next";
import { TasksPage } from "@/features/tools/tasks/components/TasksPage";

export const metadata: Metadata = {
  title: "Tasks",
  description: "Capture tasks fast with quick-add, then organise them by project, label, date, and priority.",
};

export default function TasksRoutePage() {
  // TasksPage sets the page title from the open list, so the header, sidebar, and title agree.
  return (
    <div className="w-full">
      <TasksPage />
    </div>
  );
}
