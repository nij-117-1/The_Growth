import { redirect } from "next/navigation";

/** The Story Bank is a tab in Extempore now. Old links keep working. */
export default function Page() {
  redirect("/communicate/extempore");
}
