import { redirect } from "next/navigation";

/** The Habit Tracker moved into the Tasks area. Old links keep working. */
export default function HabitTrackerMovedPage() {
  redirect("/tasks/daily-schedule");
}
