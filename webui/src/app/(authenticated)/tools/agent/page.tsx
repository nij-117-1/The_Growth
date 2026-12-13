import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { AgentsPage } from "@/features/tools/agent/components/AgentsPage";

export const metadata: Metadata = {
  title: "Agent | Tools",
  description: "Chat with an agent that uses your MCP server tools. You approve the sensitive ones.",
};

export default function AgentRoutePage() {
  return (
    <>
      <SetPageTitle title="Agent" />
      <AgentsPage />
    </>
  );
}
