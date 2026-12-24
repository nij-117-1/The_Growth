/** Root page: signed-in users go to the dashboard; the guard sends everyone else to sign in. */
import { redirect } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export default async function HomePage() {
  await validateIdentity();
  redirect("/dashboard");
}
