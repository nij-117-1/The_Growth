import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { GenerateTasksPage } from "@/features/learning/learning-tasks/components/GenerateTasksPage";

export default function LearningTasksNewRoutePage() {
  return (
    <>
      <SetPageTitle title="Generate Tasks" />
      <GenerateTasksPage />
    </>
  );
}
