import type { Metadata } from "next";
import { Patterns } from "@/features/gym/feel/components/Patterns";
import { patterns } from "@/features/gym/feel/lib/calm";
import { readInner } from "@/features/gym/feel/lib/inner-store";
import { readCheckIns } from "@/features/gym/feel/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "What helps me | Feeling Exercises" };

export default async function PatternsPage() {
  const identity = await validateIdentity();
  const [inner, checkIns] = await Promise.all([readInner(identity.username), readCheckIns(identity.username)]);
  return (
    <>
      <SetPageTitle title="" />
      <Patterns inner={inner} found={patterns(checkIns, new Date().toISOString())} checkIns={checkIns.length} />
    </>
  );
}
