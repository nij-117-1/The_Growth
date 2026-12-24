import { redirect } from "next/navigation";

/** Suggesting now happens on the list page. */
export default function NewTopicSuggestionsPage() {
  redirect("/learning/topic-suggestions");
}
