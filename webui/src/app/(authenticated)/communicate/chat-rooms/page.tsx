// src/app/(authenticated)/communicate/chat-rooms/page.tsx
/** Chat rooms: group talks with several agents and you. */
import { RoomsList, type RoomListItem } from "@/features/chat-rooms/components/rooms-list";
import { listRooms } from "@/features/chat-rooms/lib/room-store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export default async function ChatRoomsPage() {
  const identity = await validateIdentity();
  const rooms = await listRooms(identity.username);
  const items: RoomListItem[] = rooms.map((room) => ({
    id: room.id,
    title: room.title,
    topic: room.topic,
    mode: room.mode,
    people: room.participants.map(({ name, avatar }) => ({ name, avatar })),
    updated: new Date(room.updatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
  }));
  return (
    <div className="space-y-4">
      <SetPageTitle title="Chat rooms" />
      <h1 className="text-xl font-semibold">Chat rooms</h1>
      <RoomsList rooms={items} />
    </div>
  );
}
