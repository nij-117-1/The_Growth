import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { MoneyShell } from "@/features/money/components/MoneyShell";
import { PracticeMonth } from "@/features/money/components/PracticeMonth";

export const metadata: Metadata = { title: "Practice month | Money" };

export default async function MoneyPracticePage() {
  await validateIdentity();
  return (
    <MoneyShell here="/money/practice" title="Practice month" intro="Live one invented month. Make the choices and watch the balance.">
      <PracticeMonth />
    </MoneyShell>
  );
}
