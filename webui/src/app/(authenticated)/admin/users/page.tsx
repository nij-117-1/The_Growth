import { Metadata } from "next";
import { getAuditLog, listUsers } from "@/features/auth/actions/admin";
import { UserManagement } from "@/features/auth/components/user-management";
import { getUserDbType } from "@/features/auth/lib/user-store";
import { FormMessage } from "@/features/auth/components/form-message";
import { requireAdminPage } from "@/features/identity/lib/auth-guard";
import { Users } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "User Management | Admin",
  description: "Manage user accounts, roles, and permissions.",
};

const FILTERS = ["all", "active", "pending", "inactive"] as const;

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const identity = await requireAdminPage();
  const { status } = await searchParams;
  const initialFilter = FILTERS.find((f) => f === status) ?? "all";
  const [users, audit] = await Promise.all([
    listUsers().catch((error) => {
      console.error(`[ADMIN] Could not list users (${getUserDbType()}):`, error);
      return null;
    }),
    getAuditLog().catch((error) => {
      console.error("[ADMIN] Could not read the audit log:", error);
      return null;
    }),
  ]);

  return (
    <div className="space-y-6">
      <SetPageTitle title="User Management" />
      <PageHeader icon={Users} title="User Management" description="Approve new accounts, set roles, and control who can sign in." />

      {users ? (
        <UserManagement users={users} currentUser={identity.username} initialFilter={initialFilter} />
      ) : (
        <FormMessage tone="error">The user database could not be read. Check the server log, then reload.</FormMessage>
      )}

      <details className="rounded-xl border border-border bg-card px-4">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">What can each role do?</summary>
        <dl className="grid gap-2 pb-4 text-sm sm:grid-cols-[6rem_1fr]">
          <dt className="font-medium">admin</dt>
          <dd className="text-muted-foreground">Everything a user can, plus the Admin area: users, pages, shared AI key and announcements.</dd>
          <dt className="font-medium">user</dt>
          <dd className="text-muted-foreground">All learning, practice, language and tool features, with their own data and settings.</dd>
          <dt className="font-medium">others</dt>
          <dd className="text-muted-foreground">Labels for your own use. They grant no extra access.</dd>
        </dl>
        <p className="pb-4 text-sm text-muted-foreground">
          This list covers password accounts. Roles of single sign-on users come from the identity provider.
        </p>
      </details>

      <details className="rounded-xl border border-border bg-card px-4">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Recent security and admin activity</summary>
        {audit === null ? (
          <p role="alert" className="pb-4 text-sm text-destructive">The activity log could not be read. Check the server log, then reload.</p>
        ) : audit.length === 0 ? (
          <p className="pb-4 text-sm text-muted-foreground">Nothing recorded yet.</p>
        ) : (
          <ul className="divide-y divide-border pb-2 text-sm">
            {audit.map((entry, index) => (
              <li key={`${entry.at}-${index}`} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:justify-between sm:gap-4">
                <span className="min-w-0 break-words">
                  <span className="font-medium">{entry.actor}</span>: {entry.action}
                  {entry.target && <> &middot; {entry.target}</>}
                  {entry.detail && <span className="text-muted-foreground"> ({entry.detail})</span>}
                </span>
                <time dateTime={entry.at} className="shrink-0 text-muted-foreground">{entry.at.slice(0, 16).replace("T", " ")} UTC</time>
              </li>
            ))}
          </ul>
        )}
      </details>
    </div>
  );
}
