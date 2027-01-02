import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { StartCheck } from "@/features/money/components/StartCheck";
import { MONEY_NOTE } from "@/features/money/lib/topics";
import { MoneyFrame } from "@/features/personal/money/components/MoneyFrame";

export const metadata: Metadata = {
  title: "Start | Money",
  description: "Find your first step, then practise before using real money.",
};

export default async function MoneyPage() {
  await validateIdentity();
  return (
    <>
      <SetPageTitle title="Money" />
      <MoneyFrame mode="start" description={metadata.description ?? ""}>
        <StartCheck />
        <p className="text-xs text-muted-foreground">{MONEY_NOTE}</p>
      </MoneyFrame>
    </>
  );
}
