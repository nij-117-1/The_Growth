import type { Metadata } from "next";
import { Mic } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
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
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <SetPageTitle title="Extempore" />
      <PageHeader icon={Mic} title="Extempore" description="Get a topic, speak for a minute or two, hear yourself back, rate yourself, then compare with an AI rating." />
      <Extempore owner={username} initialStories={stories} />
    </div>
  );
}
