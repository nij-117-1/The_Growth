import type { Metadata } from "next";
import { ConversationsFrame } from "@/features/communicate/conversations/components/ConversationsFrame";
import { Talk } from "@/features/gym/feel/components/Talk";
import { TALK_LIMITS } from "@/features/gym/feel/types";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { plans, talks } from "@/features/people/lib/store";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = {
  title: "Everyday | Conversations",
  description: "Practise everyday conversations in a short scene, with feedback after each turn.",
};

export default async function TalkPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const [{ username }, { plan: planId }] = await Promise.all([validateIdentity(), searchParams]);
  const [saved, list] = await Promise.all([talks.read(username).catch(() => []), planId ? plans.read(username).catch(() => []) : []]);
  const plan = list.find((item) => item.id === planId);
  return (
    <>
      <SetPageTitle title="Conversations" />
      <ConversationsFrame mode="everyday" description={metadata.description ?? ""}>
        <Talk key={plan?.id ?? ""} initialSaved={saved} initialSituation={plan?.about.slice(0, TALK_LIMITS.situation)} />
      </ConversationsFrame>
    </>
  );
}
