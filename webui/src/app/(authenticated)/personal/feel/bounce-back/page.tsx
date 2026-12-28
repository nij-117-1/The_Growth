import type { Metadata } from "next";
import { BounceBack } from "@/features/gym/feel/components/BounceBack";
import { readInner } from "@/features/gym/feel/lib/inner-store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Bounce back | Feeling Exercises" };

export default async function BounceBackPage() {
  const identity = await validateIdentity();
  const { bounces } = await readInner(identity.username);
  return (
    <>
      <SetPageTitle title="" />
      <BounceBack initial={bounces} />
    </>
  );
}
