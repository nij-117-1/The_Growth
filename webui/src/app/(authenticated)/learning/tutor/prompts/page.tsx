import { redirect } from "next/navigation";

export default function TutorPromptsRedirectPage() {
  redirect("/learn/adaptive-tutor?tool=prompts");
}
