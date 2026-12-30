// src/app/(authenticated)/communicate/chat-rooms/new/page.tsx
/** Start a chat room: pick the topic, yourself, and the agents who join. */
import { MessagesSquare } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { RoomForm } from "@/features/chat-rooms/components/room-form";
import { roomAgentOptions } from "@/features/chat-rooms/lib/room-agents";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export default async function NewChatRoomPage() {
  const identity = await validateIdentity();
  const options = await roomAgentOptions(identity.username);
  return (
    <div className="space-y-6">
      <SetPageTitle title="New room" />
      <PageHeader icon={MessagesSquare} title="New chat room" description="Pick the topic, yourself, and the agents who join." />
      <RoomForm options={options} defaultUserName={identity.username} />
    </div>
  );
}
