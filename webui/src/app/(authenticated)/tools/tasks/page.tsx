import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TasksPage } from "@/features/tools/tasks/components/TasksPage";

export default function TasksRoutePage() {
  return (
    <>
      <SetPageTitle title="Task Manager" />
      <TasksPage />
    </>
  );
}
