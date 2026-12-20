import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LessonTutorPage } from "@/features/linguistic/lesson/components/pages/LessonTutorPage";

export const metadata: Metadata = {
  title: "Lesson Tutor | Linguistic",
  description: "Pick a topic and let an AI tutor teach it step by step, with check questions and feedback.",
};

export default function LessonRoutePage() {
  return (
    <>
      <SetPageTitle title="Lesson Tutor" />
      <ToolSessions toolId="linguistic.lesson" label="lesson" picker>
        <LessonTutorPage />
      </ToolSessions>
    </>
  );
}
