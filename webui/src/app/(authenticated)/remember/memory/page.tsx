import type { Metadata } from "next";
import { MemoryHub } from "@/features/gym/memory/components/MemoryHub";
import { standings } from "@/features/gym/memory/lib/levels";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Memory Gym | Mind Gym" };

export default async function MemoryPage() {
  const { username } = await validateIdentity();
  const standing = standings(await readPracticeLog(username));
  return (
    <>
      <SetPageTitle title="" />
      <MemoryHub standing={standing} />
    </>
  );
}
