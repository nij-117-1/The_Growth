import type { Metadata } from "next";
import { FigureTimer } from "@/features/gym/studio/components/FigureTimer";
import { readStudioResults } from "@/features/gym/studio/data";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";

export const metadata: Metadata = { title: "Figure drawing timer | Studio" };

export default async function Page() {
  const { rows, today } = await readStudioResults();
  return (
    <ToolFrame back="/create/studio/art" backLabel="Drawing and art" title="Figure drawing timer" blurb="Draw the whole pose fast. Big lines first, details later.">
      <FigureTimer history={{ rows, today }} />
    </ToolFrame>
  );
}
