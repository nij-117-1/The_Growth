// src/features/common/tts/actions/generate-voice.ts
/**
 * Shared server action for text-to-speech. Uses the speech endpoint the user set in AI Settings
 * (see ai/lib/speech.ts). Returns the audio as a data URL. No Python service is involved.
 */
"use server";

import { z } from "zod";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { synthesizeForUser } from "@/features/ai/lib/speech";

const voiceSchema = z.object({
  input_text: z.string().min(1).max(5000),
  voice: z.string().trim().min(1).max(100),
});

/**
 * Generates speech for the text. The voice defaults to the one set in AI Settings.
 * @returns A data URL with the audio (for example data:audio/wav;base64,...)
 */
export async function generateVoice(input_text: string, voice?: string): Promise<string> {
  let validated: z.infer<typeof voiceSchema> | null = null;
  try {
    validated = voiceSchema.parse({ input_text, voice: voice?.trim() || "default" });
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error("Invalid input: " + error.issues.map((e) => e.message).join(", "));
    }
    throw error;
  }

  const { username } = await getCurrentIdentity();
  const clip = await synthesizeForUser(username, validated.input_text, voice?.trim() || undefined);
  return `data:${clip.mimeType};base64,${clip.bytes.toString("base64")}`;
}
