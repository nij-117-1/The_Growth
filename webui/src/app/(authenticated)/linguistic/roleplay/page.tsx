import { Metadata } from "next";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { RoleplayPage } from "@/features/linguistic/roleplay/components/pages/RoleplayPage";

export const metadata: Metadata = {
  title: "Roleplay Chat | Linguistic",
  description: "Practise a real conversation with a character in your target language, with coaching on every line.",
};

export default function RoleplayRoutePage() {
  return (
    <>
      <SetPageTitle title="Roleplay Chat" />
      {/* Phones: the chat header has its own "All sessions" button, so hide the wrapper's row. */}
      <div className="max-md:[&>div:has(+.contents)]:hidden max-md:[&>p]:mb-6">
        <ToolSessions toolId="linguistic.roleplay" label="roleplay" picker>
          <RoleplayPage />
        </ToolSessions>
      </div>
    </>
  );
}
