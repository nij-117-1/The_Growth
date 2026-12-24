import { redirect } from "next/navigation";

/** Habit details moved into the Tasks area. Old links keep working. */
export default async function HabitMovedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/tasks/daily-schedule/${encodeURIComponent(id)}`);
}
