import type { Metadata } from "next";
import { Recorder } from "@/features/gym/studio/components/Recorder";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";
import { readStudioResults } from "@/features/gym/studio/data";

export const metadata: Metadata = { title: "Record and listen | Studio" };

export default async function Page() {
  const { username, rows, today } = await readStudioResults();
  return (
    <ToolFrame back="/create/studio/music" backLabel="Music" title="Record and listen" blurb="Sing or play, then hear yourself. Nothing is uploaded.">
      <Recorder owner={username} history={{ rows, today }} />
    </ToolFrame>
  );
}
