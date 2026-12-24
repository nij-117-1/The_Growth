import { redirect } from "next/navigation";

/** Habits became Daily Schedule. Old links keep working. */
export default function HabitsRenamedPage() {
  redirect("/tasks/daily-schedule");
}
