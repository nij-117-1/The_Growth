import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TasksPage } from "@/features/tools/tasks/components/TasksPage";

export const metadata: Metadata = {
  title: "Tasks",
  description: "Capture tasks fast with quick-add, then organise them by project, label, date, and priority.",
};

export default function TasksRoutePage() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <SetPageTitle title="Tasks" />
      <TasksPage />
    </div>
  );
}
