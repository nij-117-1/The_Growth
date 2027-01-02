import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SpeakingFrame } from "@/features/communicate/speaking/components/SpeakingFrame";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { Extempore } from "@/features/practice/extempore/components/Extempore";
import { readStories } from "@/features/practice/story-bank/lib/schema";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Extempore | Speaking",
  description: "Speak on a topic you choose or one the AI gives you. Listen back, rate yourself, then compare with an AI rating.",
};

const DESCRIPTION = "Get a topic, speak for a minute or two, hear yourself back, rate yourself, then compare with an AI rating.";

export default async function Page() {
  const { username } = await validateIdentity();
  const stories = readStories(await readUserData<unknown>(username, "story-bank", []));
  return (
    <>
      <SetPageTitle title="Speaking" />
      <SpeakingFrame mode="extempore" description={DESCRIPTION}>
        <Extempore owner={username} initialStories={stories} />
      </SpeakingFrame>
    </>
  );
}
