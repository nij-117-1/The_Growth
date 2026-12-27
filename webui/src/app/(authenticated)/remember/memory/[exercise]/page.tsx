import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DrillTrainer } from "@/features/gym/memory/components/DrillTrainer";
import { EXERCISES, isDrillActivity } from "@/features/gym/memory/lib/exercises";
import { standings } from "@/features/gym/memory/lib/levels";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export async function generateMetadata({ params }: { params: Promise<{ exercise: string }> }): Promise<Metadata> {
  const { exercise } = await params;
  return { title: isDrillActivity(exercise) ? `${EXERCISES[exercise].title} | Memory Drills` : "Memory Drills" };
}

export default async function ExercisePage({ params }: { params: Promise<{ exercise: string }> }) {
  const { exercise } = await params;
  if (!isDrillActivity(exercise)) notFound();
  const { username } = await validateIdentity();
  const { level } = standings(await readPracticeLog(username))[exercise];
  return (
    <>
      <SetPageTitle title="" />
      <DrillTrainer key={exercise} activity={exercise} initialLevel={level} />
    </>
  );
}
