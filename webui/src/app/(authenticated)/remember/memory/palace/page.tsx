import type { Metadata } from "next";
import { PalaceGym } from "@/features/gym/memory/components/PalaceGym";
import { standings } from "@/features/gym/memory/lib/levels";
import { readPalaces } from "@/features/gym/memory/lib/store";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MemoryDrillsFrame } from "@/features/remember/memory-drills/components/MemoryDrillsFrame";

export const metadata: Metadata = {
  title: "Memory palace | Memory Drills",
  description: "Place the items of a list along a route you know well, then walk it back in order.",
};

export default async function PalacePage() {
  const { username } = await validateIdentity();
  const [palaces, log] = await Promise.all([readPalaces(username), readPracticeLog(username)]);
  return (
    <>
      <SetPageTitle title="Memory Drills" />
      <MemoryDrillsFrame mode="palace" description={metadata.description ?? ""}>
        <PalaceGym initial={palaces} initialLevel={standings(log).palace.level} />
      </MemoryDrillsFrame>
    </>
  );
}
