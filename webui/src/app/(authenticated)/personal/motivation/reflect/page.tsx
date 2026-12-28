import { redirect } from "next/navigation";

export default function ReflectionRedirectPage() {
  redirect("/wellbeing/motivation?tool=reflect");
}