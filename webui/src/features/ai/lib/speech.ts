// src/features/ai/lib/speech.ts
/**
 * Server-only speech connections. Text-to-speech and transcription each use an
 * OpenAI-compatible endpoint set by the user in AI Settings. A blank base URL or
 * key falls back to the user's default chat profile, as in the Android app. Keys
 * are decrypted here and never sent to the browser.
 */
import "server-only";
import { resolveProfile } from "./llm";
import { readCachedSpeech, writeCachedSpeech, type SpeechClip } from "./speech-cache";
import { getUserState, revealApiKey, type SpeechKind } from "./store";

export interface SpeechConnection {
  baseUrl: string;
  apiKey: string;
  model: string;
  voice: string;
}

export const DEFAULT_TTS_VOICE = "Zephyr";

/** Thrown when a speech kind has no endpoint, key, or model yet. Callers can fall back or show a setup hint. */
export class SpeechNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpeechNotConfiguredError";
  }
}
const REQUEST_TIMEOUT_MS = 120_000;

/** Builds the connection for one speech kind. Throws a readable error when something required is missing. */
export async function resolveSpeechConnection(username: string, kind: SpeechKind): Promise<SpeechConnection> {
  const state = await getUserState(username);
  const config = state.speech?.[kind];
  const fallback = await resolveProfile(username, null);

  const baseUrl = (config?.baseUrl ?? "").trim() || (fallback?.baseUrl ?? "").trim();
  const apiKey = config?.apiKeyEncrypted
    ? revealApiKey(config).trim()
    : fallback
      ? revealApiKey(fallback).trim()
      : "";
  const model = (config?.model ?? "").trim();
  const voice = (config?.voice ?? "").trim();

  const label = kind === "tts" ? "Text to speech" : "Transcription";
  if (!baseUrl) throw new SpeechNotConfiguredError(`${label} needs a base URL. Set it in AI Settings.`);
  if (!apiKey) throw new SpeechNotConfiguredError(`${label} needs an API key. Set it in AI Settings or add a model profile.`);
  if (!model) throw new SpeechNotConfiguredError(`${label} needs a model name. Set it in AI Settings.`);

  return { baseUrl, apiKey, model, voice: voice || DEFAULT_TTS_VOICE };
}

function endpoint(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/${path}`;
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "the speech endpoint";
  }
}

/** A short, safe excerpt of an error body. Never includes request headers or keys. */
async function failureDetail(response: Response): Promise<string> {
  const raw = await response.text().catch(() => "");
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } | string; message?: string };
    const message = typeof parsed.error === "string" ? parsed.error : parsed.error?.message ?? parsed.message;
    if (message) return message.slice(0, 300);
  } catch {
    // Not JSON. Fall through to the raw text.
  }
  return raw.replace(/\s+/g, " ").slice(0, 300);
}

/** Wraps raw 16-bit mono PCM in a WAV header. */
export function pcmToWav(pcm: Buffer, sampleRate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export type { SpeechClip };

/** Turns text into audio with the user's text-to-speech endpoint. Recent repeats come from the cache. */
export async function synthesizeForUser(username: string, text: string, voice?: string): Promise<SpeechClip> {
  const connection = await resolveSpeechConnection(username, "tts");
  const url = endpoint(connection.baseUrl, "audio/speech");
  const spokenVoice = voice?.trim() || connection.voice;
  const cacheKey = { username, baseUrl: connection.baseUrl, model: connection.model, voice: spokenVoice, text };
  const cached = await readCachedSpeech(cacheKey);
  if (cached) return cached;

  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${connection.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: connection.model, input: text, voice: spokenVoice }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Speech generation failed (${response.status}) from ${hostOf(url)}: ${await failureDetail(response)}`);
  }

  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  const bytes = Buffer.from(await response.arrayBuffer());
  if (contentType.includes("json") || contentType.includes("html") || contentType.startsWith("text/")) {
    throw new Error(`${hostOf(url)} did not return audio. ${bytes.toString("utf8").slice(0, 300)}`);
  }
  if (bytes.length === 0) throw new Error("The model returned an empty audio file. Try again.");

  let clip: SpeechClip;
  if (contentType.includes("pcm")) {
    const rate = Number(/rate=(\d+)/.exec(contentType)?.[1] ?? 24000);
    clip = { bytes: pcmToWav(bytes, rate), mimeType: "audio/wav" };
  } else {
    clip = { bytes, mimeType: contentType.split(";")[0].trim() || "audio/mpeg" };
  }
  await writeCachedSpeech(cacheKey, clip);
  return clip;
}

/**
 * Transcribes one recording (base64 audio with its format: wav, mp3, webm...). The language is
 * auto-detected by the model unless one is passed. Returns the text, the detected language
 * (null when the endpoint does not report one), and the model used.
 */
export async function transcribeForUser(
  username: string,
  audioBase64: string,
  format: string,
  options: { language?: string } = {},
): Promise<{ text: string; model: string; language: string | null }> {
  const connection = await resolveSpeechConnection(username, "transcription");
  const url = endpoint(connection.baseUrl, "audio/transcriptions");
  const language = options.language?.trim();
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${connection.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: connection.model,
      input_audio: { data: audioBase64, format },
      // Verbose output adds the detected language. Extra fields are ignored by callers that only read text.
      response_format: "verbose_json",
      ...(language ? { language } : {}),
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Transcription failed (${response.status}) from ${hostOf(url)}: ${await failureDetail(response)}`);
  }
  const parsed = (await response.json().catch(() => ({}))) as { text?: unknown; language?: unknown };
  const text = typeof parsed.text === "string" ? parsed.text.trim() : "";
  if (!text) throw new Error("The model returned no transcript. Try recording again, a little louder or closer.");
  const detected = typeof parsed.language === "string" && parsed.language.trim() ? parsed.language.trim() : null;
  return { text, model: connection.model, language: detected };
}
