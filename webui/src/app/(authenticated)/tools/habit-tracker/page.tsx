import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { HabitTrackerPage } from "@/features/tools/habit-tracker/components/HabitTrackerPage";
import { HABIT_NAMESPACE, normalizeHabitData } from "@/features/tools/habit-tracker/lib/habits";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Habit Tracker | Tools",
  description: "Create daily habits, tick them off, and review streaks on the dashboard.",
};

export default async function HabitTrackerRoutePage() {
  const identity = await validateIdentity();
  const stored = await readUserData<unknown>(identity.username, HABIT_NAMESPACE, null);

  return (
    <>
      <SetPageTitle title="Habit Tracker" />
      <HabitTrackerPage initialData={normalizeHabitData(stored)} />
    </>
  );
}
