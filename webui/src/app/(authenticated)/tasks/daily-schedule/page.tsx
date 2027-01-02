import type { Metadata } from "next";
import { TasksFrame } from "@/features/tasks/tasks-app/components/TasksFrame";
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
    <TasksFrame mode="schedule" description={metadata.description ?? ""}>
      <div className="w-full space-y-4">
        <SetPageTitle title="Tasks" />
        {/* The mode name is already the frame's title, so the page keeps only what the list needs to say. */}
        <p className="text-sm text-muted-foreground">
          Your recurring tasks in time order. The list starts fresh at midnight, and missed tasks are not carried over.
        </p>
        <HabitTrackerPage initialData={normalizeHabitData(stored)} />
      </div>
    </TasksFrame>
  );
}
