import { redirect } from "next/navigation";

/** Habits moved into the Tasks area. Old links keep working. */
export default function HabitsMovedPage() {
  redirect("/tasks/daily-schedule");
}
