import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LanguageProfilesManager } from "@/features/linguistic/language-profiles/components/LanguageProfilesManager";
import { getLanguageProfilesForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";

export const metadata: Metadata = {
  title: "Language Profiles | Linguistic",
  description: "Set the native and target language pair used by every language tool.",
};

export default async function LanguageProfilesPage() {
  const initialState = await getLanguageProfilesForCurrentUser();
  return (
    <>
      <SetPageTitle title="Language Profiles" />
      <LanguageProfilesManager initialState={initialState} />
    </>
  );
}
