import type { Metadata } from "next";
import { ColourTrainer } from "@/features/gym/studio/components/ColourTrainer";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";

export const metadata: Metadata = { title: "Colour trainer | Studio" };

export default function ColourTrainerPage() {
  return (
    <ToolFrame back="/gym/studio/art" backLabel="Drawing and art" title="Colour trainer" blurb="Train your eye. Everything stays in your browser.">
      <ColourTrainer />
    </ToolFrame>
  );
}
