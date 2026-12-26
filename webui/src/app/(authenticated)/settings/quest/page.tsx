import type { Metadata } from "next";
import { QuestSettingsForm } from "@/features/activity-log/components/QuestSettingsForm";
import { readQuestSettings } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Quest mode" };

export default async function QuestSettingsPage() {
  const { username } = await validateIdentity();
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <SetPageTitle title="Quest mode" />
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Quest mode</h1>
        <p className="text-sm text-muted-foreground">Turn your progress into a game, or keep things plain. Both use the same record.</p>
      </header>
      <QuestSettingsForm settings={await readQuestSettings(username)} />
    </div>
  );
}
