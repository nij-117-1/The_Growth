import { Metadata } from "next";
import { requireAdminPage } from "@/features/identity/lib/auth-guard";
import { AdminContainer } from "@/features/masteradmin/admin/components/AdminContainer";
import { Files } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Page Manager | Admin",
  description: "Create, edit, and manage dashboard pages.",
};

export default async function AdminPagesPage() {
  await requireAdminPage();
  return (
    <div className="space-y-6">
      <SetPageTitle title="Page Manager" />
      <PageHeader icon={Files} title="Page Manager" description="Create, edit, and remove the pages listed in navigation and search." />
      <AdminContainer />
    </div>
  );
}
