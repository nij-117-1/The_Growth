import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { PracticeMonth } from "@/features/money/components/PracticeMonth";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MoneyFrame } from "@/features/personal/money/components/MoneyFrame";

export const metadata: Metadata = {
  title: "Practice month | Money",
  description: "Live one invented month. Make the choices and watch the balance.",
};

export default async function MoneyPracticePage() {
  await validateIdentity();
  return (
    <>
      <SetPageTitle title="Money" />
      <MoneyFrame mode="practice" description={metadata.description ?? ""}>
        {/* The frame shows the title and the mode switch, so the working area has no header of its own. */}
        <PracticeMonth header={null} />
      </MoneyFrame>
    </>
  );
}
