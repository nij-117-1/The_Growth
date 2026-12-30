import type { Metadata } from "next";
import { ColourTrainer } from "@/features/gym/studio/components/ColourTrainer";
import { readStudioResults } from "@/features/gym/studio/data";
import { complementRound, randomColour } from "@/features/gym/studio/lib/colour";

export const metadata: Metadata = { title: "Colour trainer | Studio" };

export default async function Page() {
  const { rows, today } = await readStudioResults();
  return <ColourTrainer history={{ rows, today }} firstMatch={randomColour(Math.random)} firstOpposite={complementRound(Math.random)} />;
}
