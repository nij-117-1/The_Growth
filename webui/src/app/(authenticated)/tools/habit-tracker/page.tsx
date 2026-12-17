import { redirect } from "next/navigation";

/** The Habit Tracker moved to the top-level Habits area. Old links keep working. */
export default function HabitTrackerMovedPage() {
  redirect("/habits");
}
