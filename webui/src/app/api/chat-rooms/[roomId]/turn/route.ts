/**
 * POST runs one turn of a chat room and returns the reply as JSON, or { kind: "user" }
 * when the floor goes to the person. The browser can cancel it with an abort signal.
 */
import { NextResponse } from "next/server";
import { UserFacingError } from "@/lib/action-result";
import { AiRateLimitError } from "@/features/ai/lib/llm";
import { currentUsername } from "@/features/agent-builder/lib/session";
import { RoomError, runRoomTurn } from "@/features/chat-rooms/lib/room-turn";

export async function POST(_req: Request, { params }: { params: Promise<{ roomId: string }> }) {
  const username = await currentUsername();
  if (!username) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { roomId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(roomId)) return NextResponse.json({ error: "Room not found" }, { status: 404 });

  try {
    const turn = await runRoomTurn(username, roomId);
    return NextResponse.json(turn);
  } catch (error) {
    if (error instanceof RoomError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof AiRateLimitError) return NextResponse.json({ error: error.message }, { status: 429 });
    if (error instanceof UserFacingError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Chat room turn failed", error);
    return NextResponse.json({ error: "The room could not reply. Try again." }, { status: 500 });
  }
}
