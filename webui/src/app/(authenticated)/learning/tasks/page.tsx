import { Suspense } from "react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TasksHubPage } from "@/features/learning/learning-tasks/components/TasksHubPage";

export default function LearningTasksRoutePage() {
  return (
    <>
      <SetPageTitle title="Learning Tasks" />
      <Suspense fallback={null}>
        <TasksHubPage />
      </Suspense>
    </>
  );
}
