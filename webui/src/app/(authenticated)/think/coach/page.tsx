import type { Metadata } from "next";
import { MathsFrame } from "@/features/gym/maths/components/MathsFrame";
import { CoachApp } from "@/features/gym/coach/components/CoachApp";
import { readCoach } from "@/features/gym/coach/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Maths Coach | Mind Gym",
  description: "Learn a maths concept from a short lesson, then train it with hints or test yourself without them.",
};

export default async function CoachPage() {
  const { username } = await validateIdentity();
  const data = await readCoach(username);
  return (
    <>
      <SetPageTitle title="" />
      <MathsFrame mode="coach" description={metadata.description ?? ""}>
        <CoachApp initial={data} />
      </MathsFrame>
    </>
  );
}
