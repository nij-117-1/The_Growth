/** Dashboard v2 is now the main dashboard at /dashboard. This address stays so old links still work. */
import { redirect } from "next/navigation";

export default function DashboardV2Redirect() {
  redirect("/dashboard");
}
