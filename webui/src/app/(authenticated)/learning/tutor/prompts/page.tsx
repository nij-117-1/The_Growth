import { redirect } from "next/navigation";

export default function TutorPromptsRedirectPage() {
  redirect("/learning/adaptive-tutor?tool=prompts");
}
