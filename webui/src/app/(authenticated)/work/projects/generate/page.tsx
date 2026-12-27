import { redirect } from "next/navigation";

export default function Redirect() {
  redirect("/work/projects?tool=generate");
}
