import { redirect } from "next/navigation";

export default function Redirect() {
  redirect("/learn/tasks?tool=guide");
}
