import { Metadata } from "next";
import { requireAdminPage } from "@/features/identity/lib/auth-guard";
import { CreditCard } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = {
  title: "Billing & Subscription | Admin",
  description: "Manage billing, subscriptions, and invoices.",
};

export default async function AdminBillingPage() {
  await requireAdminPage();
  return (
    <div className="space-y-6">
      <SetPageTitle title="Billing & Subscription" />
      <PageHeader icon={CreditCard} title="Billing & Subscription" description="Manage billing, subscriptions, and invoices." />
      <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/50 px-4 py-16 text-center">
        <p className="font-medium text-foreground">Billing is not set up yet.</p>
        <p className="max-w-md text-sm text-muted-foreground">
          Plans, subscriptions, and invoices will appear here once billing is connected.
        </p>
      </div>
    </div>
  );
}
