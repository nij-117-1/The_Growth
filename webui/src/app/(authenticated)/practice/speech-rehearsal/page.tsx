import { redirect } from "next/navigation";

/** Speech Rehearsal now lives in Extempore. Old links keep working. */
export default function Page() {
  redirect("/communicate/extempore");
}
