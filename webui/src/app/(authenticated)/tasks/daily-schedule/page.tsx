import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { HabitTrackerPage } from "@/features/tools/daily-schedule/components/HabitTrackerPage";
import { HABIT_NAMESPACE, normalizeHabitData } from "@/features/tools/daily-schedule/lib/habits";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Daily Schedule | Tasks",
  description: "Your recurring tasks at the times you choose, with streaks and completion rates.",
};

export default async function DailyScheduleRoutePage() {
  const identity = await validateIdentity();
  const stored = await readUserData<unknown>(identity.username, HABIT_NAMESPACE, null);

  return (
    <div className="w-full space-y-4">
      <SetPageTitle title="Daily Schedule" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Daily Schedule</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Your recurring tasks in time order. The list starts fresh at midnight, and missed tasks are not carried over.
        </p>
      </header>
      <HabitTrackerPage initialData={normalizeHabitData(stored)} />
    </div>
  );
}
