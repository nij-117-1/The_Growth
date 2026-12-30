import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ToolsDirectory } from "@/features/learning/components/ToolsDirectory";
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { linguisticSections } from "@/features/linguistic/lib/linguistic-sections";
import { getLanguageProfilesForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { getActiveProfile } from "@/features/linguistic/language-profiles/lib/profiles";
import { hubProgress } from "@/features/linguistic/language-profiles/lib/hub-progress";
import { ActiveLanguageNotice } from "@/features/linguistic/language-profiles/components/ActiveLanguageNotice";
import { HubNextSteps } from "@/features/linguistic/language-profiles/components/HubNextSteps";
import { AddPairButton } from "@/features/linguistic/language-profiles/components/AddPairButton";
import { PairSetup } from "@/features/linguistic/language-profiles/components/PairSetup";
import { LearningSettings } from "@/features/linguistic/language-profiles/components/LearningSettings";
import { getWordsForCurrentUser } from "@/features/linguistic/words/lib/words-store";
import { PhoneToolList } from "@/features/linguistic/language-profiles/components/PhoneToolList";

export const metadata: Metadata = {
  title: "Linguistic",
  description: "Learn a language by using it: new words, conversation practice, and quick tests.",
};

export const dynamic = "force-dynamic";

// The pair has its own block at the top of the hub, so it is not listed again as a tool.
// Empty sections are dropped so no heading shows "0 tools".
const toolSections: ToolSection[] = linguisticSections
  .filter((section) => section.id !== "profiles" && section.tools.length > 0)
  .map((section) => ({
    ...section,
    // Two Daily bites tools share the id "generate", and the shared card grid keys on id. The href is unique.
    tools: section.tools.map((tool) => ({ ...tool, id: tool.href })),
  }));
const toolCount = toolSections.reduce((total, section) => total + section.tools.length, 0);

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the first card is today's round
// with the only primary button, and the due count and progress are shown before the pair and level.
// The full tool directory is behind a disclosure on desktop (the sidebar already lists every tool).
// Phones keep the compact list. The pair and level sit below the round, not above it.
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
  const progress = hubProgress(words, profile.targetLanguage, new Date());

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

      <HubNextSteps progress={progress} />

      <section aria-labelledby="pair-heading" className="space-y-3">
        <h2 id="pair-heading" className="text-lg font-semibold">
          Your language pair
        </h2>
        <ActiveLanguageNotice profile={profile} />
        <LearningSettings key={profile.id} profile={profile} />
        <AddPairButton />
      </section>

      <section aria-labelledby="all-tools-heading" className="space-y-4 border-t pt-6">
        <h2 id="all-tools-heading" className="text-xl font-semibold">
          All tools
        </h2>
        {/* Phones: compact rows. Larger screens: a closed directory, since the sidebar lists every tool. */}
        <PhoneToolList sections={toolSections} />
        <details className="group max-md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg border bg-card px-4 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            Browse all {toolCount} tools
            <span aria-hidden className="text-muted-foreground group-open:hidden">
              Show
            </span>
            <span aria-hidden className="hidden text-muted-foreground group-open:inline">
              Hide
            </span>
          </summary>
          <div className="pt-4">
            <ToolsDirectory sections={toolSections} />
          </div>
        </details>
      </section>
    </div>
  );
}
