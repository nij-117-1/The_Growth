// src/app/(authenticated)/chat/rooms/[roomId]/page.tsx
/** One chat room. */
import { notFound } from "next/navigation";
import { RoomView } from "@/features/chat-rooms/components/room-view";
import { getRoom, listRoomMessages } from "@/features/chat-rooms/lib/room-store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

const ID_PATTERN = /^[0-9a-f-]{36}$/i;

export default async function ChatRoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  if (!ID_PATTERN.test(roomId)) notFound();
  const identity = await validateIdentity();
  const room = await getRoom(identity.username, roomId);
  if (!room) notFound();
  const messages = await listRoomMessages(identity.username, roomId);
  return (
    <div className="flex min-h-[70svh] flex-col gap-3">
      <SetPageTitle title={room.title} />
      <RoomView room={room} initialMessages={messages} />
    </div>
  );
}
