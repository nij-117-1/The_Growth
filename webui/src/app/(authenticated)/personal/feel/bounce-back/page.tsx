import type { Metadata } from "next";
import { BounceBack } from "@/features/gym/feel/components/BounceBack";
import { readInner } from "@/features/gym/feel/lib/inner-store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { FeelFrame } from "@/features/personal/feel/components/FeelFrame";

export const metadata: Metadata = {
  title: "Bounce back | Feel",
  description: "When something went wrong: what happened, what was yours, and one small retry.",
};

export default async function BounceBackPage() {
  const identity = await validateIdentity();
  const { bounces } = await readInner(identity.username);
  return (
    <>
      <SetPageTitle title="Feel" />
      <FeelFrame mode="bounce-back" description="When something went wrong: what happened, what was yours, what was not, and one small retry. About 5 minutes.">
        <BounceBack initial={bounces} />
      </FeelFrame>
    </>
  );
}
