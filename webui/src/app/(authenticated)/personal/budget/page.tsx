import type { Metadata } from "next";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { BudgetSheet } from "@/features/money/components/BudgetSheet";
import { readBudget } from "@/features/money/lib/store";
import { MONEY_NOTE } from "@/features/money/lib/topics";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MoneyFrame } from "@/features/personal/money/components/MoneyFrame";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Budget | Money",
  description: "One month on one sheet. Names and amounts only.",
};

export default async function MoneyBudgetPage() {
  const { username } = await validateIdentity();
  const budget = await readBudget(username).catch((error) => {
    console.error("[money] Could not read the budget:", error);
    return null;
  });
  const thisMonth = (await getDeviceDay()).slice(0, 7);
  return (
    <>
      <SetPageTitle title="Money" />
      <MoneyFrame mode="budget" description={metadata.description ?? ""}>
        {budget ? (
          <BudgetSheet budget={budget} thisMonth={thisMonth} />
        ) : (
          <p role="alert" className="rounded-xl border bg-card p-4 text-sm">Your budget could not be loaded. Nothing was changed. Reload the page.</p>
        )}
        <p className="text-xs text-muted-foreground">{MONEY_NOTE}</p>
      </MoneyFrame>
    </>
  );
}
