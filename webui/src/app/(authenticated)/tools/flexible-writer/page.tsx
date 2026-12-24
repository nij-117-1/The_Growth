import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { FlexibleWriterPage } from "@/features/tools/flexible-writer/components/pages/FlexibleWriterPage";

export const metadata: Metadata = {
  title: "Flexible Writer | Tools",
  description: "Paste text, say what to do with it, and get it rewritten or reshaped.",
};

export default function FlexibleWriterRoutePage() {
  return (
    <>
      <SetPageTitle title="Flexible Writer" />
      <ToolSessions toolId="tools.flexible-writer" label="draft"
        picker
        description="Paste text, say what to do with it, and get it rewritten or reshaped. Each draft keeps its own text and result."
      >
        <FlexibleWriterPage />
      </ToolSessions>
    </>
  );
}
