import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { Calculators } from "@/features/money/components/Calculators";
import { MoneyShell } from "@/features/money/components/MoneyShell";

export const metadata: Metadata = { title: "Calculators | Money" };

export default async function MoneyCalculatorsPage() {
  await validateIdentity();
  return (
    <MoneyShell here="/personal/calculators" title="Calculators" intro="The sums are done by the app, not by AI.">
      <Calculators />
    </MoneyShell>
  );
}
