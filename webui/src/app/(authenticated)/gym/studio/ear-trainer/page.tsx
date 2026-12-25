import type { Metadata } from "next";
import { EarTrainer } from "@/features/gym/studio/components/EarTrainer";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";

export const metadata: Metadata = { title: "Ear trainer | Studio" };

export default function EarTrainerPage() {
  return (
    <ToolFrame back="/gym/studio/music" backLabel="Music" title="Ear trainer" blurb="Listen, then name what you heard. Everything stays in your browser.">
      <EarTrainer />
    </ToolFrame>
  );
}
