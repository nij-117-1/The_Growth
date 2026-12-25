import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getLanguageProfilesForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { getActiveProfile } from "@/features/linguistic/language-profiles/lib/profiles";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { getMemoryForCurrentUser } from "@/features/linguistic/memory/store";
import { PLACES } from "@/features/linguistic/shared/places";
import { TodaySession } from "@/features/linguistic/today/components/TodaySession";
import { pickPlace, REVIEW_MAX } from "@/features/linguistic/today/lib/session";
import { getWordsForCurrentUser } from "@/features/linguistic/words/lib/words-store";
import { dueWords } from "@/features/linguistic/words/lib/words";

export const metadata: Metadata = {
  title: "Today's Session | Linguistic",
  description: "Review, learn one new thing and use it, in about ten minutes.",
};

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const languages = await getLanguageProfilesForCurrentUser();
  const profile = getActiveProfile(languages);
  const now = new Date();

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <SetPageTitle title="Today's Session" />
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Today&apos;s Session</h1>
      <ToolLanguagePair />
      {languages.chosen && <Session profileId={profile.id} language={profile.targetLanguage} now={now} />}
    </div>
  );
}

async function Session({ profileId, language, now }: { profileId: string; language: string; now: Date }) {
  const [words, memory] = await Promise.all([getWordsForCurrentUser(), getMemoryForCurrentUser()]);
  const storageKey = `linguistic-today:v1:${profileId}:${language}`;
  return (
    <TodaySession
      key={storageKey}
      storageKey={storageKey}
      language={language}
      nextPlace={pickPlace(PLACES, memory.practice)}
      dueCards={dueWords(words, language, now).slice(0, REVIEW_MAX)}
      asOf={now.toISOString()}
    />
  );
}
