import { Metadata } from "next";
import { getAllUsers } from "@/features/auth/actions/admin";
import { UserManagement } from "@/features/auth/components/user-management";
import { Users } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "User Management | Admin",
  description: "Manage user accounts, roles, and permissions.",
};

export default async function AdminUsersPage() {
  const users = await getAllUsers();

  return (
    <div className="space-y-6">
      <SetPageTitle title="User Management" />
      <PageHeader icon={Users} title="User Management" description="Create accounts, assign roles, and activate or deactivate users." />
      <UserManagement initialUsers={users} />
    </div>
  );
}
