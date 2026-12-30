import type { Metadata } from "next";
import { MathsTrack } from "@/features/gym/maths/components/MathsTrack";
import { dueKinds } from "@/features/gym/maths/lib/progress";
import { readMaths } from "@/features/gym/maths/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Maths | Mind Gym" };

export default async function MathsPage() {
  const { username } = await validateIdentity();
  const progress = await readMaths(username);
  return (
    <>
      <SetPageTitle title="" />
      <MathsTrack initial={progress} due={dueKinds(progress, new Date())} owner={username} />
    </>
  );
}
