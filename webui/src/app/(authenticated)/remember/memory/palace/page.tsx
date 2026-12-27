import type { Metadata } from "next";
import { PalaceGym } from "@/features/gym/memory/components/PalaceGym";
import { standings } from "@/features/gym/memory/lib/levels";
import { readPalaces } from "@/features/gym/memory/lib/store";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Memory Palace | Memory Drills" };

export default async function PalacePage() {
  const { username } = await validateIdentity();
  const [palaces, log] = await Promise.all([readPalaces(username), readPracticeLog(username)]);
  return (
    <>
      <SetPageTitle title="" />
      <PalaceGym initial={palaces} initialLevel={standings(log).palace.level} />
    </>
  );
}
