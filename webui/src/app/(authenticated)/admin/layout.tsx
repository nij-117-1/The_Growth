import { redirect } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { AreaShell } from "@/components/layout/area-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const identity = await validateIdentity();
  const isAdmin = identity.groups.some((g) => g.toLowerCase() === "admin");

  if (!isAdmin) {
    redirect("/dashboard");
  }

  return <AreaShell areaId="admin">{children}</AreaShell>;
}
