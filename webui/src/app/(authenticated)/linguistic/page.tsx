import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import { linguisticSections } from "@/features/linguistic/lib/linguistic-sections";
import { getLanguageProfilesForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { getActiveProfile } from "@/features/linguistic/language-profiles/lib/profiles";
import { ActiveLanguageNotice } from "@/features/linguistic/language-profiles/components/ActiveLanguageNotice";
import { LanguageProfilesManager } from "@/features/linguistic/language-profiles/components/LanguageProfilesManager";

export const metadata: Metadata = {
  title: "Linguistic",
  description: "AI-powered language tools for idiomatic expressions and more.",
};

export const dynamic = "force-dynamic";

export default async function LinguisticPage() {
  const languages = await getLanguageProfilesForCurrentUser();

  // Before a pair is chosen, show only the pair picker. The tools stay hidden until then.
  if (!languages.chosen) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <SetPageTitle title="Linguistic" />
        <LanguageProfilesManager initialState={languages} mode="choose" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Linguistic" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Linguistic</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Learn language the natural way: idiomatic expressions with meaning, cultural context, and
          real-world usage.
        </p>
      </header>

      <ActiveLanguageNotice profile={getActiveProfile(languages)} />

      <ToolsDirectory sections={linguisticSections} />
    </div>
  );
}
