/**
 * Receives one speech segment from Live Transcription, transcribes it with the user's
 * transcription endpoint, and saves it to the session. A route handler (not a server action)
 * so segment uploads do not queue behind other actions on the page.
 *
 * POST multipart fields: file (WAV), sessionId, index.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { transcribeForUser } from "@/features/ai/lib/speech";
import { appendSegment, getSession } from "@/features/utilities/live-transcription/lib/store";
import type { SegmentResponse, TranscriptSegment } from "@/features/utilities/live-transcription/types";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_INDEX = 1_000_000;

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
  let username: string;
  try {
    ({ username } = await getCurrentIdentity());
  } catch {
    return fail(401, "Sign in again to continue.");
  }

  const form = await request.formData().catch(() => null);
  if (!form) return fail(400, "Expected an audio segment.");

  const file = form.get("file");
  const sessionId = String(form.get("sessionId") ?? "");
  const index = Number(form.get("index"));

  if (!(file instanceof File) || file.size === 0) return fail(400, "The segment is empty.");
  if (file.size > MAX_BYTES) return fail(413, "The segment is too large.");
  if (!sessionId || sessionId.length > 64) return fail(400, "Missing session.");
  if (!Number.isInteger(index) || index < 0 || index > MAX_INDEX) return fail(400, "Invalid segment position.");

  const session = await getSession(username, sessionId);
  if (!session) return fail(404, "This session no longer exists.");

  const audioBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  let transcript: { text: string; model: string; language: string | null };
  try {
    transcript = await transcribeForUser(username, audioBase64, "wav");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Transcription failed.";
    // The endpoint returns no text when the audio holds no speech. That is not a failure.
    if (message.includes("returned no transcript")) return fail(422, "No speech detected in this segment.");
    return fail(502, message);
  }

  const segment: TranscriptSegment = {
    index,
    text: transcript.text,
    language: transcript.language,
    createdAt: new Date().toISOString(),
  };
  const updated = await appendSegment(username, sessionId, segment);
  if (!updated) return fail(404, "This session no longer exists.");

  const body: SegmentResponse = { segment, model: transcript.model };
  return NextResponse.json(body);
}
