// src/features/common/ASR/actions/transcribe.ts
/**
 * Shared server action for speech-to-text. Uses the transcription endpoint the user set in
 * AI Settings (see ai/lib/speech.ts). No Python service is involved.
 */
"use server";

import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { transcribeForUser } from "@/features/ai/lib/speech";
import type { ASRResponse } from "../types";

const KNOWN_FORMATS = ["wav", "mp3", "webm", "ogg", "m4a", "flac", "aac"] as const;

function formatOf(file: File): string {
  const fromName = file.name.split(".").pop()?.toLowerCase() ?? "";
  if ((KNOWN_FORMATS as readonly string[]).includes(fromName)) return fromName;
  const fromType = file.type.split("/")[1]?.split(";")[0]?.toLowerCase() ?? "";
  return (KNOWN_FORMATS as readonly string[]).includes(fromType) ? fromType : "webm";
}

/** Transcribes the audio in the form's `file` field. Throws a readable error on failure. */
export async function transcribeAudio(formData: FormData): Promise<ASRResponse> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) throw new Error("No audio was recorded.");
  if (file.size > 25 * 1024 * 1024) throw new Error("The recording is too large. Keep it under 25 MB.");

  const { username } = await getCurrentIdentity();
  const audioBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  const { text, model, language } = await transcribeForUser(username, audioBase64, formatOf(file));
  return { text, language, model };
}
