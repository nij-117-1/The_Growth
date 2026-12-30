import { listAiProfiles } from "@/features/ai/actions/profiles";
import { readQuestSettings } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SettingsTabs } from "@/features/settings/settings-tabs";
import { aiSetup, aiNeedsSetup, questLabel } from "@/features/settings/lib/setup-status";

export const dynamic = "force-dynamic";

/** Settings shell: the section switcher, with a mark for AI setup and the Quest state. */
export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const { username } = await validateIdentity();
  const [profiles, quest] = await Promise.all([listAiProfiles(), readQuestSettings(username)]);
  // If the profiles cannot be read, show no mark rather than a false warning.
  const aiNeeds = profiles.ok
    ? aiNeedsSetup(aiSetup(profiles.data.profiles, profiles.data.defaults))
    : false;

  return (
    <>
      <SettingsTabs status={{ aiNeedsSetup: aiNeeds, quest: questLabel(quest.system) }} />
      {children}
    </>
  );
}
