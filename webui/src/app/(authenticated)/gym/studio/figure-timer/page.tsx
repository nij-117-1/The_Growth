import type { Metadata } from "next";
import { FigureTimer } from "@/features/gym/studio/components/FigureTimer";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";

export const metadata: Metadata = { title: "Figure drawing timer | Studio" };

export default function FigureTimerPage() {
  return (
    <ToolFrame back="/gym/studio/art" backLabel="Drawing and art" title="Figure drawing timer" blurb="Draw the whole pose fast. Big lines first, details later.">
      <FigureTimer />
    </ToolFrame>
  );
}
