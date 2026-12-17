import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { HabitTrackerPage } from "@/features/tools/habit-tracker/components/HabitTrackerPage";
import { HABIT_NAMESPACE, normalizeHabitData } from "@/features/tools/habit-tracker/lib/habits";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Habits",
  description: "Track daily, weekday, and weekly habits, with streaks, charts, and metrics.",
};

export default async function HabitsRoutePage() {
  const identity = await validateIdentity();
  const stored = await readUserData<unknown>(identity.username, HABIT_NAMESPACE, null);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <SetPageTitle title="Habits" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Habits</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Log today&apos;s habits, read your streaks and charts, and manage what you track. Your habits are saved to your account.
        </p>
      </header>
      <HabitTrackerPage initialData={normalizeHabitData(stored)} />
    </div>
  );
}
