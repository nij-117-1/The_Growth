import { Metadata } from "next";
import { CreditCard } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = {
  title: "Billing & Subscription | Admin",
  description: "Manage billing, subscriptions, and invoices.",
};

export default function AdminBillingPage() {
  return (
    <div className="space-y-6">
      <SetPageTitle title="Billing & Subscription" />
      <PageHeader icon={CreditCard} title="Billing & Subscription" description="Manage billing, subscriptions, and invoices." />
      <div className="rounded-lg border border-border bg-card p-8 text-center text-muted-foreground">
        Billing management will be implemented here.
      </div>
    </div>
  );
}
