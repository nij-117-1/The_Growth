import { redirect } from "next/navigation";

/** Promise Land moved into the Tasks area. Old links keep working. */
export default function PromiseLandMovedPage() {
  redirect("/tasks/promise-land");
}
