import { redirect } from "next/navigation";

export default function Redirect() {
  redirect("/learning/roadmap?tool=daily-plan");
}
