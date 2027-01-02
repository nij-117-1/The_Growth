import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { Calculators } from "@/features/money/components/Calculators";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MONEY_NOTE } from "@/features/money/lib/topics";
import { MoneyFrame } from "@/features/personal/money/components/MoneyFrame";

export const metadata: Metadata = {
  title: "Calculators | Money",
  description: "The sums are done by the app, not by AI.",
};

export default async function MoneyCalculatorsPage() {
  await validateIdentity();
  return (
    <>
      <SetPageTitle title="Money" />
      <MoneyFrame mode="calculators" description={metadata.description ?? ""}>
        <Calculators />
        <p className="text-xs text-muted-foreground">{MONEY_NOTE}</p>
      </MoneyFrame>
    </>
  );
}
