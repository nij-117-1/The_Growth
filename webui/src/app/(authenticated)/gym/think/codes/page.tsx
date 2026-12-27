import type { Metadata } from "next";
import { Codebreaker } from "@/features/gym/codes/components/Codebreaker";
import { readCodeProgress } from "@/features/gym/codes/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Codebreaker | Mind Gym" };

export default async function CodebreakerPage() {
  const { username } = await validateIdentity();
  const progress = await readCodeProgress(username);
  return (
    <>
      <SetPageTitle title="" />
      <Codebreaker username={username} initial={progress} />
    </>
  );
}
