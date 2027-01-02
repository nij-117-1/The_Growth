import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TasksAssistantPage } from "@/features/tools/tasks/components/TasksAssistantPage";

export const metadata: Metadata = {
  title: "Assistant | Tasks",
  description: "Chat with the assistant to add, finish and look up tasks, create projects and open views.",
};

export default function TasksAssistantRoutePage() {
  return (
    <>
      <SetPageTitle title="Tasks" />
      <TasksAssistantPage />
    </>
  );
}
