import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { TheoreticalForm } from "@/features/practice/testing-portal/components/forms/TheoreticalForm";

export const metadata: Metadata = {
  title: "Theoretical Questions | Test yourself",
  description: "Generate theoretical and open-ended questions on any topic.",
};

export default function TheoreticalRoutePage() {
  return (
    <>
      <SetPageTitle title="Theoretical Questions" />
      <ToolSessions toolId="practice.testing-portal.theoretical" label="question set" picker description={metadata.description}>
        <TheoreticalForm />
      </ToolSessions>
    </>
  );
}
