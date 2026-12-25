import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import { linguisticSections } from "@/features/linguistic/lib/linguistic-sections";
import { getLanguageProfilesForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { getActiveProfile } from "@/features/linguistic/language-profiles/lib/profiles";
import { ActiveLanguageNotice } from "@/features/linguistic/language-profiles/components/ActiveLanguageNotice";
import { HubNextSteps } from "@/features/linguistic/language-profiles/components/HubNextSteps";
import { AddPairButton } from "@/features/linguistic/language-profiles/components/AddPairButton";
import { PairSetup } from "@/features/linguistic/language-profiles/components/PairSetup";
import { LearningSettings } from "@/features/linguistic/language-profiles/components/LearningSettings";
import { getWordsForCurrentUser } from "@/features/linguistic/words/lib/words-store";
import { dueWords } from "@/features/linguistic/words/lib/words";
import { PhoneToolList } from "@/features/linguistic/language-profiles/components/PhoneToolList";

export const metadata: Metadata = {
  title: "Linguistic",
  description: "Learn a language by using it: new words, conversation practice, and quick tests.",
};

export const dynamic = "force-dynamic";

// The pair has its own bar at the top of the hub, so it is not listed again as a tool.
const toolSections = linguisticSections.filter((section) => section.id !== "profiles");

export default async function LinguisticPage() {
  const languages = await getLanguageProfilesForCurrentUser();

  // Before a pair is chosen, this page asks only for that. The sidebar still lists the tools.
  if (!languages.chosen) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <SetPageTitle title="Linguistic" />
        <header className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Learn a language by using it</h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Pick up new words, practise them in conversation, and check what you remember. First, tell
            us two things. You can change them any time.
          </p>
        </header>
        <PairSetup initialState={languages} />
      </div>
    );
  }

  const profile = getActiveProfile(languages);

  const words = await getWordsForCurrentUser().catch((error) => {
    console.error("[linguistic] Could not load saved words:", error);
    return [];
  });
  const dueCount = dueWords(words, profile.targetLanguage, new Date()).length;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 max-md:space-y-4 md:space-y-8">
      <SetPageTitle title="Linguistic" />

      <header className="space-y-2 max-md:space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Get better at <bdi>{profile.targetLanguage}</bdi>
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Learn a little, use it, then check yourself. A short round each day is enough.
        </p>
      </header>

      <ActiveLanguageNotice profile={profile} />
      <AddPairButton />

      <LearningSettings key={profile.id} profile={profile} />

      <HubNextSteps dueCount={dueCount} />

      <section aria-labelledby="all-tools-heading" className="space-y-4 border-t pt-6">
        <h2 id="all-tools-heading" className="text-xl font-semibold">
          All tools
        </h2>
        {/* Phones: compact rows. Larger screens: the card directory. */}
        <PhoneToolList sections={toolSections} />
        <div className="max-md:hidden">
          <ToolsDirectory sections={toolSections} />
        </div>
      </section>
    </div>
  );
}
