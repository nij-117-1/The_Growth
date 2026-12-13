import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LearningTaskListPage } from "@/features/learning/learning-tasks/components/LearningTaskListPage";

export default function LearningTasksRoutePage() {
  return (
    <>
      <SetPageTitle title="Learning Tasks" />
      <LearningTaskListPage />
    </>
  );
}
