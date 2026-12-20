import { redirect } from "next/navigation";

/** Reminders moved into the Tasks area. Old links keep working. */
export default function RemindersMovedPage() {
  redirect("/tasks/reminders");
}
