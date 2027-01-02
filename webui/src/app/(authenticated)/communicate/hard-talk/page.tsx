import type { Metadata } from "next";
import { ConversationsFrame } from "@/features/communicate/conversations/components/ConversationsFrame";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { HardTalk } from "@/features/people/components/HardTalk";
import { plans } from "@/features/people/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const metadata: Metadata = {
  title: "Prepare a hard talk | Conversations",
  description: "Plan a hard conversation step by step, then rehearse it before you have it.",
};

export default async function Page() {
  const { username } = await validateIdentity();
  const items = await plans.read(username);
  return (
    <>
      <SetPageTitle title="Conversations" />
      <ConversationsFrame mode="hard-talk" description={metadata.description ?? ""}>
        <HardTalk initial={items} today={dateKey(new Date())} />
      </ConversationsFrame>
    </>
  );
}
