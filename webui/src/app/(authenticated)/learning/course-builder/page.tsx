import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { CourseBuilderPage, COURSE_BUILDER_TOOL_ID } from "@/features/learning/course-builder/components/CourseBuilderPage";

export const metadata: Metadata = {
  title: "Course Builder | Learning",
  description: "Build a topic one chapter at a time. Ask for the next chapter, and say what you expect in it.",
};

export default function CourseBuilderRoute() {
  return (
    <>
      <SetPageTitle title="Course Builder" />
      <ToolSessions toolId={COURSE_BUILDER_TOOL_ID} label="course" picker>
        <CourseBuilderPage />
      </ToolSessions>
    </>
  );
}
