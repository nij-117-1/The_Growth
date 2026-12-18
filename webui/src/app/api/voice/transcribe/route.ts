// src/app/api/voice/transcribe/route.ts
/**
 * Shared speech-to-text for any input field with a mic button. The browser sends one recording as
 * 16 kHz mono WAV (see features/voice/lib/audio.ts). This route transcribes it with the user's
 * transcription endpoint from AI Settings and returns the text. Route handler, so audio uploads
 * are plain multipart and do not go through a server action.
 *
 * POST multipart field: file (WAV). Response: { text, language, model }.
 */
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { SpeechNotConfiguredError, transcribeForUser } from "@/features/ai/lib/speech";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;

function fail(status: number, error: string, code?: string) {
  return NextResponse.json({ error, code }, { status });
}

export async function POST(request: NextRequest) {
  let username: string;
  try {
    ({ username } = await getCurrentIdentity());
  } catch {
    return fail(401, "Sign in again to continue.");
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) return fail(400, "No audio was recorded.");
  if (file.size > MAX_BYTES) return fail(413, "The recording is too large. Keep it shorter.");

  try {
    const audioBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const { text, model, language } = await transcribeForUser(username, audioBase64, "wav");
    return NextResponse.json({ text, language, model });
  } catch (error) {
    if (error instanceof SpeechNotConfiguredError) return fail(409, error.message, "not-configured");
    const message = error instanceof Error ? error.message : "Transcription failed.";
    if (message.includes("returned no transcript")) return fail(422, "No speech was heard. Try again, a little closer to the mic.", "no-speech");
    return fail(502, message);
  }
}
