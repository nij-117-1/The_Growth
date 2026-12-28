import { redirect } from "next/navigation";

export default function MotivationQuoteRedirectPage() {
  redirect("/personal/motivation?tool=quote");
}