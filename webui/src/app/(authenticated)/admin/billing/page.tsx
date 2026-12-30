// Adopted design (design-lab, 2026-12-30). Differs on purpose: it states what is connected today (no payment provider, real seat counts, the shared key's billing side) and shows what the page will hold once billing exists, instead of one "not set up" box with no next step.
import { Metadata } from "next";
import Link from "next/link";
import { requireAdminPage } from "@/features/identity/lib/auth-guard";
import { listUsers } from "@/features/auth/actions/admin";
import { getSharedAiSettings } from "@/features/ai/actions/settings";
import { CreditCard } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { StatusList } from "@/features/admin-console/status-list";
import { countAccounts, modelUsageStatus, type StatusItem } from "@/features/admin-console/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Billing & Subscription | Admin",
  description: "Manage billing, subscriptions, and invoices.",
};

const COMING_SOON = [
  { name: "Plan", text: "The plan in use and when it renews." },
  { name: "Seats", text: "Accounts in use against the plan's limit." },
  { name: "Invoices", text: "Past invoices, ready to download." },
];

export default async function AdminBillingPage() {
  await requireAdminPage();
  const [users, shared] = await Promise.all([listUsers().catch(() => null), getSharedAiSettings()]);
  const counts = users ? countAccounts(users) : null;

  const connected: StatusItem[] = [
    {
      label: "Payments",
      value: "Not connected",
      detail: "No payment provider is set up, so nothing is charged and no invoices are sent yet.",
      tone: "attention",
    },
    counts
      ? {
          label: "Seats in use",
          value: `${counts.active} active`,
          detail: `${counts.pending} waiting for approval, ${counts.inactive} inactive.`,
          tone: "on",
        }
      : { label: "Seats in use", value: "Could not load", tone: "attention" },
    shared.ok
      ? modelUsageStatus(shared.data)
      : { label: "Model usage", value: "Could not load", detail: shared.error, tone: "attention" },
  ];

  return (
    <div className="space-y-6">
      <SetPageTitle title="Billing & Subscription" />
      <PageHeader icon={CreditCard} title="Billing & Subscription" description="Plans, seats and invoices for this workspace." />
      <div className="grid max-w-5xl gap-4 lg:grid-cols-2 lg:items-start">
        <Card>
          <CardHeader>
            <CardTitle>Connected now</CardTitle>
            <CardDescription>What this workspace can track or bill today.</CardDescription>
          </CardHeader>
          <CardContent>
            <StatusList label="Billing status" items={connected} className="sm:grid-cols-1" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>When billing is connected</CardTitle>
            <CardDescription>This page will show three things.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3">
              {COMING_SOON.map((item) => (
                <li key={item.name} className="rounded-lg border border-dashed border-border bg-muted/50 p-4">
                  <p className="font-medium text-foreground">{item.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <Link
              href="/admin/settings"
              className={buttonVariants({ variant: "outline" }) + " h-11 w-full sm:w-auto md:h-8 max-lg:pointer-coarse:h-11"}
            >
              Open System Settings
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
