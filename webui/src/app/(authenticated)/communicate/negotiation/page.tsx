import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NegotiationPage } from "@/features/practice/negotiation/components/pages/NegotiationPage";

export const metadata: Metadata = {
  title: "Negotiation Practice | Practice",
  description: "Rehearse a money or terms conversation before the real one, with a coach at your side.",
};

export default function NegotiationRoutePage() {
  return (
    <>
      <SetPageTitle title="Negotiation Practice" />
      <ToolSessions toolId="practice.negotiation" label="negotiation" picker title="Negotiation Practice" description={metadata.description}>
        <NegotiationPage />
      </ToolSessions>
    </>
  );
}
