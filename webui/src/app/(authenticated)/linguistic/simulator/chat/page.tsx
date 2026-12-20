import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SimulatorChatPage } from "@/features/linguistic/simulator/components/pages/SimulatorChatPage";

export const metadata: Metadata = {
  title: "Simulator Chat | Linguistic",
  description: "Hold a running, in-character conversation with a simulated persona.",
};

export default function SimulatorChatRoutePage() {
  return (
    <>
      <SetPageTitle title="Simulator Chat" />
      <ToolSessions toolId="linguistic.simulator-chat" label="simulation" picker>
        <SimulatorChatPage />
      </ToolSessions>
    </>
  );
}
