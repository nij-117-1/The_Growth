/** The preview has moved into the "By skill" view. This keeps old links working. */
import { redirect } from "next/navigation";

export default function SkillPreviewRedirect() {
  redirect("/dashboard?view=skill");
}
