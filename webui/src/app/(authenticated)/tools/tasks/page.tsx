import { redirect } from "next/navigation";

/** The Task Manager moved to the top-level Tasks area. Old links keep working. */
export default function TasksMovedPage() {
  redirect("/tasks");
}
