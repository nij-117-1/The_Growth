import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { Extempore } from "@/features/practice/extempore/components/Extempore";
import { readStories } from "@/features/practice/story-bank/lib/schema";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Extempore",
  description: "Speak on a topic you choose or one the AI gives you. Listen back, rate yourself, then compare with an AI rating.",
};

export default async function Page() {
  const { username } = await validateIdentity();
  const stories = readStories(await readUserData<unknown>(username, "story-bank", []));
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <SetPageTitle title="Extempore" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Extempore</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Get a topic, speak for a minute or two, hear yourself back, rate yourself, then compare with an AI rating.</p>
      </header>
      <Extempore owner={username} initialStories={stories} />
    </div>
  );
}
