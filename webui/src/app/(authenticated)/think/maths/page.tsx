import type { Metadata } from "next";
import { MathsFrame } from "@/features/gym/maths/components/MathsFrame";
import { MathsTrack } from "@/features/gym/maths/components/MathsTrack";
import { dueKinds } from "@/features/gym/maths/lib/progress";
import { readMaths } from "@/features/gym/maths/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Maths | Mind Gym",
  description: "Practise maths one topic at a time, with no timer. Type your answer, check it, and track what needs more work.",
};

export default async function MathsPage() {
  const { username } = await validateIdentity();
  const progress = await readMaths(username);
  return (
    <>
      <SetPageTitle title="" />
      <MathsFrame mode="track" description={metadata.description ?? ""}>
        <MathsTrack initial={progress} due={dueKinds(progress, new Date())} owner={username} />
      </MathsFrame>
    </>
  );
}
