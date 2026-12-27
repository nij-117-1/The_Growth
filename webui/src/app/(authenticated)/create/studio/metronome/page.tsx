import type { Metadata } from "next";
import { Metronome } from "@/features/gym/studio/components/Metronome";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";

export const metadata: Metadata = { title: "Metronome | Studio" };

export default function Page() {
  return (
    <ToolFrame back="/create/studio/music" backLabel="Music" title="Metronome" blurb="A steady click to practise with.">
      <Metronome />
    </ToolFrame>
  );
}
