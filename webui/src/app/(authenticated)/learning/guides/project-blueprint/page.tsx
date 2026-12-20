import { redirect } from "next/navigation";

export default function Redirect() {
  // The Projects hub has a Blueprint tab, so land on that tab.
  redirect("/learning/projects?tool=blueprint");
}
