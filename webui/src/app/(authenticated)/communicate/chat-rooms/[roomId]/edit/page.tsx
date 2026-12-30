// src/app/(authenticated)/communicate/chat-rooms/[roomId]/edit/page.tsx
/** Change a room's topic, people, jobs, and turn settings. */
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { RoomForm } from "@/features/chat-rooms/components/room-form";
import { roomAgentOptions } from "@/features/chat-rooms/lib/room-agents";
import { getRoom } from "@/features/chat-rooms/lib/room-store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

const ID_PATTERN = /^[0-9a-f-]{36}$/i;

export default async function EditChatRoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  if (!ID_PATTERN.test(roomId)) notFound();
  const identity = await validateIdentity();
  const room = await getRoom(identity.username, roomId);
  if (!room) notFound();
  const options = await roomAgentOptions(identity.username);
  // An agent that is no longer eligible stays listed, so it can be taken out of the room.
  const kept = room.participants
    .filter((p) => !options.some((o) => o.id === p.id))
    .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, about: p.about, kind: "agent" as const }));
  return (
    <div className="space-y-6">
      <SetPageTitle title={`Edit ${room.title}`} />
      <PageHeader icon={Pencil} title="Edit room" description="Change a room's topic, people, jobs, and turn settings." />
      <RoomForm options={[...options, ...kept]} room={room} defaultUserName={identity.username} />
    </div>
  );
}
