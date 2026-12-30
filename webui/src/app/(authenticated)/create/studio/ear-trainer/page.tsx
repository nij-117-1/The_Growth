import type { Metadata } from "next";
import { EarTrainer } from "@/features/gym/studio/components/EarTrainer";
import { readStudioResults } from "@/features/gym/studio/data";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";

export const metadata: Metadata = { title: "Ear trainer | Studio" };

export default async function Page({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { mode } = await searchParams;
  const { rows, today } = await readStudioResults();
  return (
    <ToolFrame wide back="/create/studio/music" backLabel="Music" title="Ear trainer" blurb="Listen, then name what you heard. Your answers are saved; no sound is.">
      <EarTrainer history={{ rows, today }} initialMode={typeof mode === "string" ? mode : undefined} />
    </ToolFrame>
  );
}
