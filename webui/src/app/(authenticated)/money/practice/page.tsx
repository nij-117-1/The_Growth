import type { Metadata } from "next";
import { PiggyBank } from "lucide-react";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { PageHeader } from "@/features/common/components/page-header";
import { PracticeMonth } from "@/features/money/components/PracticeMonth";
import { PracticeTabs } from "@/features/money/components/PracticeTabs";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Practice month | Money" };

export default async function MoneyPracticePage() {
  await validateIdentity();
  return (
    <>
      <SetPageTitle title="" />
      <PracticeMonth
        header={
          <>
            <PageHeader icon={PiggyBank} title="Practice month" description="Live one invented month. Make the choices and watch the balance." />
            <PracticeTabs />
          </>
        }
      />
    </>
  );
}
