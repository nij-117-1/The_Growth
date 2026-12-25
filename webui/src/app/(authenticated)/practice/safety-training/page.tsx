import { Metadata } from "next";
import Link from "next/link";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { resolveToday } from "@/features/practice/practice-log/lib/data";
import { Courses } from "@/features/practice/safety-training/components/Courses";
import { Drills } from "@/features/practice/safety-training/components/Drills";
import { normalizeRecords } from "@/features/practice/safety-training/lib/records";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Safety drills and courses | Practice",
  description: "What would you do? Safety scenes, a compression rhythm, and your course and certificate dates.",
};

export const dynamic = "force-dynamic";

export default async function SafetyTrainingPage() {
  const { username } = await validateIdentity();
  const records = normalizeRecords(await readUserData<unknown>(username, "safety-training", []));
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4 max-sm:p-0 sm:p-6">
      <SetPageTitle title="Safety drills and courses" />
      <header>
        <h1 className="text-2xl font-semibold max-sm:text-xl">Safety drills and courses</h1>
        <p className="text-sm text-muted-foreground">
          In an emergency, call your emergency number first (for example 999, 112 or 911). These drills do not replace training in person.
        </p>
        <p className="flex flex-wrap gap-x-4">
          {[
            ["self-defence", "Self-defence steps"],
            ["swimming", "Swimming steps"],
            ["first-aid", "First aid steps"],
          ].map(([id, title]) => (
            <Link key={id} href={`/skills/${id}`} className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">
              {title}
            </Link>
          ))}
        </p>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section aria-label="Drills" className="min-w-0">
          <Drills />
        </section>
        <section aria-label="Lessons and courses" className="min-w-0 space-y-2">
          <h2 className="text-lg font-semibold">Lessons and courses</h2>
          <Courses initial={records} today={resolveToday(undefined)} />
        </section>
      </div>
    </div>
  );
}
