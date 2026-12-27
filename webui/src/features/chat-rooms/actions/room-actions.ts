"use server";

/**
 * Server actions for chat rooms. Each one works only on the signed-in user's rooms.
 * The client sends only ids and text: participant names and profiles are rebuilt here
 * from the server's own agent data, so a client cannot add an agent that is not allowed.
 */
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { UserFacingError } from "@/lib/action-result";
import { addRoom, appendRoomMessage, getRoom, listRoomMessages, removeRoom, updateRoom } from "../lib/room-store";
import { roomAgentOptions } from "../lib/room-agents";
import { catchUpRoom, RoomError } from "../lib/room-turn";
import {
  cleanUser,
  LIMITS,
  mentionedIds,
  roomDraftProblem,
  type Room,
  type RoomDraft,
  type RoomMessage,
  type RoomParticipant,
} from "../lib/room-model";

export type RoomResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string };

const ROOMS_PATH = "/communicate/chat-rooms";

async function currentUser() {
  return (await validateIdentity()).username;
}

function plainError(error: unknown): string {
  if (error instanceof UserFacingError) return error.message;
  console.error("Chat room action failed", error);
  return "Something went wrong. Try again.";
}

/** Checks the draft, then rebuilds the participants from the server's own list of agents allowed in rooms. */
async function participantsFor(username: string, draft: RoomDraft): Promise<RoomParticipant[] | string> {
  const problem = roomDraftProblem(draft);
  if (problem) return problem;
  const options = new Map((await roomAgentOptions(username)).map((option) => [option.id, option]));
  const participants: RoomParticipant[] = [];
  for (const picked of draft.participants) {
    const option = options.get(picked.id);
    if (!option) return "One of the agents is no longer available. Pick the agents again.";
    participants.push({
      id: option.id,
      name: option.name,
      avatar: option.avatar,
      about: option.about,
      task: picked.task.trim().slice(0, LIMITS.taskChars),
    });
  }
  return participants;
}

function settingsFrom(draft: RoomDraft) {
  return {
    title: draft.title.trim().slice(0, LIMITS.titleChars),
    topic: draft.topic.trim().slice(0, LIMITS.topicChars),
    mode: draft.mode,
    turnLimit: draft.turnLimit,
    user: cleanUser(draft.user),
  };
}

export async function createChatRoom(draft: RoomDraft): Promise<RoomResult<{ id: string }>> {
  try {
    const username = await currentUser();
    const participants = await participantsFor(username, draft);
    if (typeof participants === "string") return { ok: false, error: participants };
    const now = new Date().toISOString();
    const room: Room = {
      id: randomUUID(),
      ...settingsFrom(draft),
      participants,
      summary: "",
      summaryUpTo: 0,
      createdAt: now,
      updatedAt: now,
    };
    await addRoom(username, room);
    revalidatePath(ROOMS_PATH);
    return { ok: true, id: room.id };
  } catch (error) {
    return { ok: false, error: plainError(error) };
  }
}

export async function updateChatRoom(roomId: string, draft: RoomDraft): Promise<RoomResult> {
  try {
    const username = await currentUser();
    const participants = await participantsFor(username, draft);
    if (typeof participants === "string") return { ok: false, error: participants };
    const updated = await updateRoom(username, roomId, (room) => ({
      ...room,
      ...settingsFrom(draft),
      participants,
      updatedAt: new Date().toISOString(),
    }));
    if (!updated) return { ok: false, error: "This room no longer exists." };
    revalidatePath(ROOMS_PATH);
    revalidatePath(`${ROOMS_PATH}/${roomId}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: plainError(error) };
  }
}

export async function deleteChatRoom(roomId: string): Promise<RoomResult> {
  try {
    const username = await currentUser();
    const removed = await removeRoom(username, roomId);
    if (!removed) return { ok: false, error: "This room no longer exists." };
    revalidatePath(ROOMS_PATH);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: plainError(error) };
  }
}

/** Adds the user's message. Names in @ are recorded so the next turn answers them first. */
export async function postRoomMessage(roomId: string, text: string): Promise<RoomResult<{ message: RoomMessage }>> {
  try {
    const username = await currentUser();
    const body = text.trim();
    if (!body) return { ok: false, error: "Type a message first." };
    if (body.length > 4000) return { ok: false, error: "Keep a message under 4000 characters." };
    const room = await getRoom(username, roomId);
    if (!room) return { ok: false, error: "This room no longer exists." };
    const message: RoomMessage = {
      id: randomUUID(),
      speakerId: "user",
      speakerName: room.user.name,
      text: body,
      mentions: mentionedIds(body, room.participants),
      createdAt: new Date().toISOString(),
    };
    await appendRoomMessage(username, roomId, message);
    return { ok: true, message };
  } catch (error) {
    return { ok: false, error: plainError(error) };
  }
}

export async function loadRoomMessages(roomId: string): Promise<RoomResult<{ messages: RoomMessage[] }>> {
  try {
    const username = await currentUser();
    // Check the room belongs to this user before reading its messages (same check as posting).
    const room = await getRoom(username, roomId);
    if (!room) return { ok: false, error: "This room no longer exists." };
    return { ok: true, messages: await listRoomMessages(username, roomId) };
  } catch (error) {
    return { ok: false, error: plainError(error) };
  }
}

export async function catchUpChatRoom(roomId: string): Promise<RoomResult<{ text: string }>> {
  try {
    const username = await currentUser();
    return { ok: true, text: await catchUpRoom(username, roomId) };
  } catch (error) {
    if (error instanceof RoomError) return { ok: false, error: error.message };
    return { ok: false, error: plainError(error) };
  }
}
