import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { CourseBuilderPage } from "@/features/learning/course-builder/components/CourseBuilderPage";
import { COURSE_BUILDER_TOOL_ID } from "@/features/learning/course-builder/lib/tool-id";

export const metadata: Metadata = {
  title: "Course Builder | Learning",
  description: "Build a topic one chapter at a time. Ask for the next chapter, and say what you expect in it.",
};

interface CourseBuilderRouteProps {
  searchParams: Promise<{ session?: string }>;
}

/** Session ids are short tokens. Anything else is ignored, so the page opens its normal view. */
const SESSION_ID = /^[A-Za-z0-9_-]{1,40}$/;

export default async function CourseBuilderRoute({ searchParams }: CourseBuilderRouteProps) {
  const { session } = await searchParams;
  const initialSessionId = session && SESSION_ID.test(session) ? session : undefined;
  return (
    <>
      <SetPageTitle title="Course Builder" />
      <ToolSessions toolId={COURSE_BUILDER_TOOL_ID} label="course" picker initialSessionId={initialSessionId}>
        <CourseBuilderPage />
      </ToolSessions>
    </>
  );
}
