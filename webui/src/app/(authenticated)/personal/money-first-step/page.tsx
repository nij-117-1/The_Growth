import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { MoneyShell } from "@/features/money/components/MoneyShell";
import { StartCheck } from "@/features/money/components/StartCheck";

export const metadata: Metadata = { title: "Money" };

export default async function MoneyPage() {
  await validateIdentity();
  return (
    <MoneyShell here="/personal/money-first-step" title="Money" intro="Find your first step, then practise before using real money.">
      <StartCheck />
    </MoneyShell>
  );
}
