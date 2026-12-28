import { redirect } from "next/navigation";

export default function ReflectionRedirectPage() {
  redirect("/personal/motivation?tool=reflect");
}