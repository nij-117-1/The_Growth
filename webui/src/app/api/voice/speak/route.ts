// src/app/api/voice/speak/route.ts
/**
 * Shared text-to-speech for every "listen" button. Turns one short passage into audio with the
 * user's text-to-speech endpoint from AI Settings and streams the audio bytes back. The browser
 * plays long text in passages (see features/voice/lib/speech-text.ts).
 *
 * POST JSON: { text, voice? }. Response: audio bytes with their content type.
 */
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { SpeechNotConfiguredError, synthesizeForUser } from "@/features/ai/lib/speech";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  text: z.string().trim().min(1).max(5000),
  voice: z.string().trim().max(100).optional(),
});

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

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, "Send between 1 and 5000 characters of text.");

  try {
    const clip = await synthesizeForUser(username, parsed.data.text, parsed.data.voice);
    return new Response(new Uint8Array(clip.bytes), {
      headers: { "Content-Type": clip.mimeType, "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof SpeechNotConfiguredError) return fail(409, error.message, "not-configured");
    return fail(502, error instanceof Error ? error.message : "Speech generation failed.");
  }
}
