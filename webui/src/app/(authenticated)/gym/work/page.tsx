import type { Metadata } from "next";
import Link from "next/link";
import { findExercise } from "@/features/gym/catalog";
import { Portfolio } from "@/features/gym/journey/components/Portfolio";
import type { WorkItem } from "@/features/gym/journey/lib/progress";
import { readAttempts } from "@/features/gym/lib/store";
import { practiceDay } from "@/features/gym/practice/lib/session";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "My work | Mind Gym" };

export default async function GymWorkPage() {
  const { username } = await validateIdentity();
  let items: WorkItem[] | null = null;
  try {
    items = (await readAttempts(username)).map((attempt) => ({
      ...attempt,
      day: dateKey(new Date(attempt.createdAt)),
      title: findExercise(attempt.exerciseId)?.title ?? "Older exercise",
    }));
  } catch (error) {
    console.error("[gym] Could not read attempts:", error);
  }

  const extraDays = await readPracticeLog(username)
    .then((log) => log.map(practiceDay))
    .catch((error) => {
      console.error("[gym] Could not read the practice log:", error);
      return [];
    });

  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-5xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">My work</h1>
          <p className="text-sm text-muted-foreground">Everything you saved, and how it has changed.</p>
          <p className="text-sm text-muted-foreground">
            Emotion check-ins are kept separately.{" "}
            <Link href="/wellbeing/feel/check-in" className="inline-flex min-h-11 items-center underline underline-offset-4 sm:min-h-6">
              See your check-ins
            </Link>
          </p>
        </header>
        {items === null ? (
          <p role="alert" className="rounded-xl border bg-card p-4 text-sm text-destructive">
            Your saved work could not be loaded. It has not been deleted. Reload to try again.
          </p>
        ) : (
          <Portfolio initial={items} today={dateKey(new Date())} extraDays={extraDays} />
        )}
      </div>
    </>
  );
}
