// src/app/(authenticated)/dashboard/page.tsx
/**
 * Application hub. Lists every subapp from the registry in src/lib/apps.ts as
 * cards. Entries marked adminOnly are hidden from non-admin users.
 */
import Link from "next/link";
import { ArrowUpRight, LayoutDashboard } from "lucide-react";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { apps } from "@/lib/apps";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const identity = await validateIdentity();
  const isAdmin = identity.groups.includes("admin");
  const visibleApps = apps.filter((app) => !app.adminOnly || isAdmin);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="mx-auto w-full max-w-screen-2xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-xl border border-violet-500/20 bg-gradient-to-br from-violet-500/10 to-blue-500/10 p-2.5">
              <LayoutDashboard className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Welcome back, {identity.username}</h1>
              <p className="text-sm text-muted-foreground">Choose an app to get started</p>
            </div>
          </div>
          <div className="mt-4 h-px bg-gradient-to-r from-violet-500/50 via-blue-500/50 to-transparent" />
        </header>

        <section aria-labelledby="applications-heading">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 id="applications-heading" className="text-lg font-semibold tracking-tight">
                Applications
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Every tool available to your account.
              </p>
            </div>
            <span className="hidden rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground sm:inline-flex">
              {visibleApps.length} {visibleApps.length === 1 ? "app" : "apps"}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleApps.map((app) => (
              <Link
                key={app.name}
                href={app.href}
                className="group rounded-2xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="mb-7 flex items-start justify-between">
                  <div className="rounded-xl border bg-muted/30 p-2.5">
                    <app.icon className={`h-5 w-5 ${app.color}`} aria-hidden="true" />
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {app.category}
                </p>
                <h3 className="font-semibold tracking-tight">{app.name}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{app.description}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
