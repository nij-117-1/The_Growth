/**
 * Saved chat rooms. The room list and each room's messages are kept in the user's
 * own data folder: one file for the list, and one file per room for its messages,
 * so a long room does not slow down the list. Every change runs under the file lock.
 * Server only. Each function takes the owner's username, which comes from the session.
 */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { Room, RoomMessage } from "./room-model";

const INDEX = "chat-rooms";
const messagesNamespace = (roomId: string) => `chat-room-${roomId}`;

interface RoomIndex {
  rooms: Room[];
}

interface RoomMessages {
  messages: RoomMessage[];
}

export async function listRooms(username: string): Promise<Room[]> {
  const { rooms } = await readUserData<RoomIndex>(username, INDEX, { rooms: [] });
  return [...rooms].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getRoom(username: string, roomId: string): Promise<Room | undefined> {
  const { rooms } = await readUserData<RoomIndex>(username, INDEX, { rooms: [] });
  return rooms.find((room) => room.id === roomId);
}

export async function listRoomMessages(username: string, roomId: string): Promise<RoomMessage[]> {
  const { messages } = await readUserData<RoomMessages>(username, messagesNamespace(roomId), { messages: [] });
  return messages;
}

export async function addRoom(username: string, room: Room): Promise<void> {
  await updateUserData<RoomIndex>(username, INDEX, { rooms: [] }, (current) => ({ rooms: [room, ...current.rooms] }));
}

/** Changes a room's settings. Returns the updated room, or undefined when it does not exist. */
export async function updateRoom(username: string, roomId: string, change: (room: Room) => Room): Promise<Room | undefined> {
  let updated: Room | undefined;
  await updateUserData<RoomIndex>(username, INDEX, { rooms: [] }, (current) => ({
    rooms: current.rooms.map((room) => {
      if (room.id !== roomId) return room;
      updated = change(room);
      return updated;
    }),
  }));
  return updated;
}

/** Writes a new summary only when no other turn has moved the summary point since it was read. */
export async function saveRoomSummary(
  username: string,
  roomId: string,
  summary: string,
  summaryUpTo: number,
  expectedUpTo: number,
): Promise<void> {
  await updateRoom(username, roomId, (room) => (room.summaryUpTo === expectedUpTo ? { ...room, summary, summaryUpTo } : room));
}

export async function removeRoom(username: string, roomId: string): Promise<boolean> {
  let found = false;
  await updateUserData<RoomIndex>(username, INDEX, { rooms: [] }, (current) => {
    found = current.rooms.some((room) => room.id === roomId);
    return { rooms: current.rooms.filter((room) => room.id !== roomId) };
  });
  if (found) await updateUserData<RoomMessages>(username, messagesNamespace(roomId), { messages: [] }, () => ({ messages: [] }));
  return found;
}

/** Adds a message and bumps the room's last-changed time. */
export async function appendRoomMessage(username: string, roomId: string, message: RoomMessage): Promise<void> {
  await updateUserData<RoomMessages>(username, messagesNamespace(roomId), { messages: [] }, (current) => ({
    messages: [...current.messages, message],
  }));
  await updateRoom(username, roomId, (room) => ({ ...room, updatedAt: message.createdAt }));
}
