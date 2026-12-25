import { AreaShell } from "@/components/layout/area-shell";
import { getLanguageProfilesForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { getActiveProfile } from "@/features/linguistic/language-profiles/lib/profiles";
import { LanguagePairProvider } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { AskAssistant } from "@/features/linguistic/assistant/components/AskAssistant";

export default async function LinguisticLayout({ children }: { children: React.ReactNode }) {
  // Every Linguistic tool reads the chosen pair from here, so the pair is loaded once per page.
  const state = await getLanguageProfilesForCurrentUser();
  const pair = { profile: getActiveProfile(state), chosen: state.chosen };
  return (
    <AreaShell areaId="linguistic">
      <LanguagePairProvider value={pair}>
        {children}
        <AskAssistant />
      </LanguagePairProvider>
    </AreaShell>
  );
}
