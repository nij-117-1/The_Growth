import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { findUserByUsername } from "@/features/auth/lib/user-store";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { FormMessage } from "@/features/auth/components/form-message";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { Badge } from "@/components/ui/badge";
import { AccountSecurity } from "@/features/settings/account-security";
import { Appearance } from "@/features/settings/appearance";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account" };

const SOURCES = {
  local: "Username and password",
  sso: "Single sign-on",
  dev: "Development fallback (no sign-in)",
};

export default async function AccountPage() {
  const identity = await validateIdentity();
  const account = identity.authSource === "local" ? await findUserByUsername(identity.username) : undefined;

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <SetPageTitle title="Account" />
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
        <p className="text-sm text-muted-foreground">Who you are here, what you can do, and how to keep the account safe.</p>
      </header>

      {account?.mustChangePassword && (
        <FormMessage tone="info">An admin set your password. Change it now so only you know it.</FormMessage>
      )}

      <section aria-labelledby="profile-heading" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 id="profile-heading" className="mb-3 text-lg font-semibold">Profile</h2>
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[10rem_1fr] sm:gap-y-3 max-sm:[&>dd:not(:last-child)]:mb-2">
          <dt className="text-muted-foreground">Username</dt>
          <dd className="break-all font-medium">{identity.username}</dd>
          <dt className="text-muted-foreground">Email</dt>
          <dd className="break-all font-medium">{identity.email}</dd>
          <dt className="text-muted-foreground">Sign-in method</dt>
          <dd className="font-medium">{SOURCES[identity.authSource]}</dd>
          <dt className="text-muted-foreground">Roles</dt>
          <dd>
            <span className="flex flex-wrap gap-1">
              {identity.groups.length ? identity.groups.map((role) => <Badge key={role} variant="secondary">{role}</Badge>) : "None"}
            </span>
            <span className="mt-1 block text-muted-foreground">
              {hasAdminRole(identity.groups)
                ? "You can manage users, pages and shared settings."
                : "Ask an admin if you need access to the Admin area."}
            </span>
          </dd>
        </dl>
      </section>

      {account ? (
        <AccountSecurity />
      ) : (
        <FormMessage tone="info">Your password and sessions are managed outside this app.</FormMessage>
      )}
      <Appearance />
    </div>
  );
}
