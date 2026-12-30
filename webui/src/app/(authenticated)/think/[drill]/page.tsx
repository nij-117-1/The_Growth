import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trainer } from "@/features/gym/think/components/Trainer";
import { DRILLS, isDrillId } from "@/features/gym/think/lib/drills";
import { readProgress } from "@/features/gym/think/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export async function generateMetadata({ params }: { params: Promise<{ drill: string }> }): Promise<Metadata> {
  const { drill } = await params;
  return { title: isDrillId(drill) ? `${DRILLS[drill].title} | Mind Gym` : "Mind Gym" };
}

export default async function DrillPage({ params }: { params: Promise<{ drill: string }> }) {
  const { drill } = await params;
  if (!isDrillId(drill)) notFound();
  const { username } = await validateIdentity();
  const progress = await readProgress(username);
  return (
    <>
      <SetPageTitle title={DRILLS[drill].title} />
      <Trainer key={drill} drill={drill} initial={progress} />
    </>
  );
}
