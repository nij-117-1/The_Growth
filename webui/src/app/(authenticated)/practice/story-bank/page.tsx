import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { StoryBank } from "@/features/practice/story-bank/components/StoryBank";
import { readStories } from "@/features/practice/story-bank/lib/schema";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = { title: "Story Bank", description: "Keep true moments from your life, shape them, and practise telling them. Useful for interviews and talks too." };

export default async function Page() {
  const { username } = await validateIdentity();
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <SetPageTitle title="Story Bank" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Story Bank</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Keep true moments from your life, shape them, and practise telling them. Useful for interviews and talks too.</p>
      </header>
      <StoryBank initial={readStories(await readUserData<unknown>(username, "story-bank", []))} />
    </div>
  );
}
