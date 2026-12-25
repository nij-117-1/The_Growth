import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findExercise } from "@/features/gym/catalog";
import { ExerciseRunner } from "@/features/gym/components/ExerciseRunner";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const exercise = findExercise((await params).id);
  return { title: exercise ? `${exercise.title} | Mind Gym` : "Mind Gym" };
}

export default async function ExercisePage({ params }: { params: Promise<{ id: string }> }) {
  const exercise = findExercise((await params).id);
  if (!exercise) notFound();
  return (
    <>
      <SetPageTitle title="" />
      <ExerciseRunner key={exercise.id} exercise={exercise} />
    </>
  );
}
