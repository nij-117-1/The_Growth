import type { Metadata } from "next";
import { RhythmTrainer } from "@/features/gym/studio/components/RhythmTrainer";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";

export const metadata: Metadata = { title: "Rhythm trainer | Studio" };

export default function RhythmTrainerPage() {
  return (
    <ToolFrame back="/gym/studio/music" backLabel="Music" title="Rhythm trainer" blurb="Listen to one bar, then tap it back.">
      <RhythmTrainer />
    </ToolFrame>
  );
}
