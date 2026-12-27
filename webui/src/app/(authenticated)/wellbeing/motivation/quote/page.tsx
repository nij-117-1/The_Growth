import { redirect } from "next/navigation";

export default function MotivationQuoteRedirectPage() {
  redirect("/wellbeing/motivation?tool=quote");
}