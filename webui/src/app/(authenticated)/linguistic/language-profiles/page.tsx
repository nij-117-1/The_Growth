import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LanguageProfilesManager } from "@/features/linguistic/language-profiles/components/LanguageProfilesManager";
import { getLanguageProfilesForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";

export const metadata: Metadata = {
  title: "Language Profiles | Linguistic",
  description: "Choose your language and the one you are learning. Every language tool uses this pair.",
};

export default async function LanguageProfilesPage() {
  const initialState = await getLanguageProfilesForCurrentUser();
  return (
    <>
      <SetPageTitle title="Language Profiles" />
      {/* Re-read when the pair is switched or added from the navbar. */}
      <LanguageProfilesManager key={`${initialState.activeProfileId}:${initialState.profiles.length}`} initialState={initialState} />
    </>
  );
}
