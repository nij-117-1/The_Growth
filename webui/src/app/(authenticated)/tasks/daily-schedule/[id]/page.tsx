import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { HabitDetail } from "@/features/tools/daily-schedule/components/HabitDetail";
import { HABIT_NAMESPACE, normalizeHabitData } from "@/features/tools/daily-schedule/lib/habits";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Daily Schedule | Tasks",
};

export default async function DailyScheduleDetailRoutePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const identity = await validateIdentity();
  const data = normalizeHabitData(await readUserData<unknown>(identity.username, HABIT_NAMESPACE, null));
  const habit = data.habits.find((item) => item.id === id);
  if (!habit) notFound();

  return (
    <div className="w-full space-y-4">
      <SetPageTitle title={habit.name} />
      <HabitDetail initialData={data} habitId={id} />
    </div>
  );
}
