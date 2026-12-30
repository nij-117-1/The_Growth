import type { Metadata } from "next";
import { Breathing } from "@/features/gym/feel/components/Breathing";
import { PauseRecord } from "@/features/gym/feel/components/PauseRecord";
import { readInner } from "@/features/gym/feel/lib/inner-store";
import { pauseHistory } from "@/features/gym/feel/lib/pause";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Pause and Reframe | Feeling Exercises" };

export default async function PausePage() {
  const identity = await validateIdentity();
  const inner = await readInner(identity.username);
  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-xl space-y-6">
        <Breathing />
        <PauseRecord history={pauseHistory(inner.moments)} />
      </div>
    </>
  );
}
