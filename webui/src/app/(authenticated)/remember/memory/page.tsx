import type { Metadata } from "next";
import { MemoryHub } from "@/features/gym/memory/components/MemoryHub";
import { standings } from "@/features/gym/memory/lib/levels";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MemoryDrillsFrame } from "@/features/remember/memory-drills/components/MemoryDrillsFrame";

export const metadata: Metadata = {
  title: "Drills | Memory Drills",
  description: "Learn one memory technique, study, hide, then recall by typing.",
};

export default async function MemoryPage() {
  const { username } = await validateIdentity();
  const standing = standings(await readPracticeLog(username));
  return (
    <>
      <SetPageTitle title="Memory Drills" />
      <MemoryDrillsFrame mode="drills" description={metadata.description ?? ""}>
        <MemoryHub standing={standing} />
      </MemoryDrillsFrame>
    </>
  );
}
