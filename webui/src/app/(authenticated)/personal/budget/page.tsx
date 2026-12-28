import type { Metadata } from "next";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { BudgetSheet } from "@/features/money/components/BudgetSheet";
import { MoneyShell } from "@/features/money/components/MoneyShell";
import { readBudget } from "@/features/money/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My budget | Money" };

export default async function MoneyBudgetPage() {
  const { username } = await validateIdentity();
  const budget = await readBudget(username).catch((error) => {
    console.error("[money] Could not read the budget:", error);
    return null;
  });
  const thisMonth = (await getDeviceDay()).slice(0, 7);
  return (
    <MoneyShell here="/personal/budget" title="My budget" intro="One month on one sheet. Names and amounts only.">
      {budget ? (
        <BudgetSheet budget={budget} thisMonth={thisMonth} />
      ) : (
        <p role="alert" className="rounded-xl border bg-card p-4 text-sm">Your budget could not be loaded. Nothing was changed. Reload the page.</p>
      )}
    </MoneyShell>
  );
}
