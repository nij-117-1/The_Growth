import type { Metadata } from "next";
import { ChordPlayer } from "@/features/gym/studio/components/ChordPlayer";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";

export const metadata: Metadata = { title: "Chord and tune player | Studio" };

export default function Page() {
  return (
    <ToolFrame back="/create/studio/music" backLabel="Music" title="Chord and tune player" blurb="Type it, then hear it.">
      <ChordPlayer />
    </ToolFrame>
  );
}
