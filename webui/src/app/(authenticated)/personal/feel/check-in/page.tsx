import type { Metadata } from "next";
import { CheckIn } from "@/features/gym/feel/components/CheckIn";
import { readCheckIns } from "@/features/gym/feel/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { FeelFrame } from "@/features/personal/feel/components/FeelFrame";

export const metadata: Metadata = {
  title: "Check-in | Feel",
  description: "Name what you feel and how strong it is, and see your past check-ins.",
};

export default async function CheckInPage() {
  const identity = await validateIdentity();
  const history = await readCheckIns(identity.username);
  const asOf = new Date().toISOString();
  return (
    <>
      <SetPageTitle title="Feel" />
      <FeelFrame mode="check-in" description="Name what you feel and how strong it is. About 1 minute. Check-ins are saved to your account.">
        <CheckIn initial={history} asOf={asOf} />
      </FeelFrame>
    </>
  );
}
