import { requireAdminPage } from "@/features/identity/lib/auth-guard";
import { AreaShell } from "@/components/layout/area-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return <AreaShell areaId="admin">{children}</AreaShell>;
}
