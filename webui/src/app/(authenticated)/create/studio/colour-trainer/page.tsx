import type { Metadata } from "next";
import { ColourTrainer } from "@/features/gym/studio/components/ColourTrainer";
import { readStudioResults } from "@/features/gym/studio/data";
import { complementRound, randomColour } from "@/features/gym/studio/lib/colour";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";

export const metadata: Metadata = { title: "Colour trainer | Studio" };

export default async function Page() {
  const { rows, today } = await readStudioResults();
  return (
    <ToolFrame back="/create/studio/art" backLabel="Drawing and art" title="Colour trainer" blurb="Train your eye. Your scores are saved.">
      <ColourTrainer history={{ rows, today }} firstMatch={randomColour(Math.random)} firstOpposite={complementRound(Math.random)} />
    </ToolFrame>
  );
}
