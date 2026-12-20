import { redirect } from "next/navigation";

/** Counter & Countdown moved into the Tasks area. Old links keep working. */
export default function CounterMovedPage() {
  redirect("/tasks/counters");
}
