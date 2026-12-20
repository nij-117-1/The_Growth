import { redirect } from "next/navigation";

// Roleplay Coach was merged into Roleplay Chat. Old links land on the merged tool.
export default function RoleplayAssessRoutePage() {
  redirect("/linguistic/roleplay");
}
