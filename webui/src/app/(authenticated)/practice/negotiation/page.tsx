import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NegotiationPage } from "@/features/practice/negotiation/components/pages/NegotiationPage";

export const metadata: Metadata = {
  title: "Negotiation Practice | Practice",
  description: "Trade offers with an AI opponent, and have a coach review your drafts before you send them.",
};

export default function NegotiationRoutePage() {
  return (
    <>
      <SetPageTitle title="Negotiation Practice" />
      <ToolSessions toolId="practice.negotiation" label="negotiation" picker>
        <NegotiationPage />
      </ToolSessions>
    </>
  );
}
