// src/app/(authenticated)/communicate/chat-rooms/new/page.tsx
/** Start a chat room: pick the topic, yourself, and the agents who join. */
import { RoomForm } from "@/features/chat-rooms/components/room-form";
import { roomAgentOptions } from "@/features/chat-rooms/lib/room-agents";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export default async function NewChatRoomPage() {
  const identity = await validateIdentity();
  const options = await roomAgentOptions(identity.username);
  return (
    <div className="space-y-4">
      <SetPageTitle title="New room" />
      <h1 className="text-xl font-semibold">New chat room</h1>
      <p className="text-sm text-muted-foreground">Pick the topic, yourself, and the agents who join.</p>
      <RoomForm options={options} defaultUserName={identity.username} />
    </div>
  );
}
