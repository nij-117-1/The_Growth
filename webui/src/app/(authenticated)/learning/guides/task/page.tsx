import { redirect } from "next/navigation";

export default function Redirect() {
  redirect("/learning/tasks?tool=guide");
}
