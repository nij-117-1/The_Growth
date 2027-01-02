import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { DailyLessonFrame } from "@/features/linguistic/daily-lesson/components/DailyLessonFrame";
import { getLanguageProfilesForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { getActiveProfile } from "@/features/linguistic/language-profiles/lib/profiles";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { getMemoryForCurrentUser } from "@/features/linguistic/memory/store";
import { PLACES } from "@/features/linguistic/shared/places";
import { TodaySession } from "@/features/linguistic/today/components/TodaySession";
import { pickPlace, placesCovered, REVIEW_MAX } from "@/features/linguistic/today/lib/session";
import { getWordsForCurrentUser } from "@/features/linguistic/words/lib/words-store";
import { dueWords } from "@/features/linguistic/words/lib/words";

const DESCRIPTION = "Review, learn one new thing and use it, in about ten minutes.";

export const metadata: Metadata = {
  title: "Lesson | Daily Lesson",
  description: DESCRIPTION,
};

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const languages = await getLanguageProfilesForCurrentUser();
  const profile = getActiveProfile(languages);
  const now = new Date();

  return (
    <>
      <SetPageTitle title="Daily Lesson" />
      <DailyLessonFrame mode="lesson" description={DESCRIPTION}>
        <div className="mx-auto w-full max-w-3xl space-y-4">
          <ToolLanguagePair />
          {languages.chosen && <Session profileId={profile.id} language={profile.targetLanguage} now={now} />}
        </div>
      </DailyLessonFrame>
    </>
  );
}

async function Session({ profileId, language, now }: { profileId: string; language: string; now: Date }) {
  const [words, memory] = await Promise.all([getWordsForCurrentUser(), getMemoryForCurrentUser()]);
  const storageKey = `linguistic-today:v1:${profileId}:${language}`;
  const due = dueWords(words, language, now);
  return (
    <TodaySession
      key={storageKey}
      storageKey={storageKey}
      language={language}
      nextPlace={pickPlace(PLACES, memory.practice)}
      dueCards={due.slice(0, REVIEW_MAX)}
      dueTotal={due.length}
      covered={placesCovered(PLACES, memory.practice)}
      placeCount={PLACES.length}
      asOf={now.toISOString()}
    />
  );
}
