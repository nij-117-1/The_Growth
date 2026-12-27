import type { Metadata } from "next";
import { RhythmTrainer } from "@/features/gym/studio/components/RhythmTrainer";
import { readStudioResults } from "@/features/gym/studio/data";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";

export const metadata: Metadata = { title: "Rhythm trainer | Studio" };

export default async function Page({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { level } = await searchParams;
  const { rows, today } = await readStudioResults();
  return (
    <ToolFrame back="/create/studio/music" backLabel="Music" title="Rhythm trainer" blurb="Listen, then tap it back. Your scores are saved.">
      <RhythmTrainer history={{ rows, today }} initialLevel={typeof level === "string" ? level : undefined} />
    </ToolFrame>
  );
}
