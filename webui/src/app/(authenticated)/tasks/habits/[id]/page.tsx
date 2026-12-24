import { redirect } from "next/navigation";

/** Habits became Daily Schedule. Old links keep working. */
export default async function HabitRenamedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/tasks/daily-schedule/${encodeURIComponent(id)}`);
}
