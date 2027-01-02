import { Suspense } from "react";
import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TasksHubPage } from "@/features/learning/learning-tasks/components/TasksHubPage";
import { StudyPlanFrame } from "@/features/learn/study-plan/components/StudyPlanFrame";

const DESCRIPTION = "Learn by doing: a list of practical tasks toward your goal, and a Task Guide that gives mentor feedback on new ones.";

export const metadata: Metadata = {
  title: "Learning Tasks | Study Plan",
  description: DESCRIPTION,
};

export default function LearningTasksRoutePage() {
  return (
    <>
      <SetPageTitle title="Study Plan" />
      <StudyPlanFrame mode="tasks" description={DESCRIPTION}>
        <Suspense fallback={null}>
          <TasksHubPage />
        </Suspense>
      </StudyPlanFrame>
    </>
  );
}
