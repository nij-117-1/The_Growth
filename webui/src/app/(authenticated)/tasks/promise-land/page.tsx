import { redirect } from "next/navigation";

/** Promise Land is now the Promises page. Old links keep working. */
export default function PromiseLandRenamedPage() {
  redirect("/tasks/promises");
}
