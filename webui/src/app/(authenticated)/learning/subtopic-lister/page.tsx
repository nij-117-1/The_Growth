import { redirect } from "next/navigation";

export default function Redirect() {
  redirect("/learning/topic-suggestions?tool=subtopics");
}
