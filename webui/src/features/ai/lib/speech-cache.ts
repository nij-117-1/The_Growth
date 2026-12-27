// src/features/ai/lib/speech-cache.ts
/**
 * Server-only (filesystem) cache of text-to-speech clips, so repeating a word or sentence
 * does not call the speech API again. One folder per user under DATA_DIR/speech-cache.
 *
 * - A clip expires 24 hours after it was last played.
 * - Each user's folder is capped in size. The least recently played clips go first.
 * - One file per clip: the content type on the first line, then the audio bytes.
 *
 * The cache is only a shortcut: any read or write problem counts as a miss and never
 * stops speech from being generated.
 */
import { createHash, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { dataPath } from "../../../lib/data-dir";

export const SPEECH_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const SPEECH_CACHE_MAX_BYTES = 100 * 1024 * 1024;
const SWEEP_INTERVAL_MS = 60 * 60 * 1000;
let lastSweep = 0;

export interface SpeechClip {
  bytes: Buffer;
  mimeType: string;
}

/** Everything that changes how a clip sounds. */
export interface SpeechCacheKey {
  username: string;
  baseUrl: string;
  model: string;
  voice: string;
  text: string;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

function cacheRoot(): string {
  return dataPath("speech-cache");
}

/** Names are hashes, so neither a username nor the text can shape the path. */
function clipFile({ username, baseUrl, model, voice, text }: SpeechCacheKey): string {
  return path.join(cacheRoot(), sha256(username), sha256(JSON.stringify([baseUrl, model, voice, text])));
}

/** The saved clip, or null when there is none or it has expired. A hit restarts the 24 hours. */
export async function readCachedSpeech(key: SpeechCacheKey, now = Date.now()): Promise<SpeechClip | null> {
  const file = clipFile(key);
  try {
    if (now - (await fs.stat(file)).mtimeMs >= SPEECH_CACHE_TTL_MS) {
      await fs.unlink(file);
      return null;
    }
    const raw = await fs.readFile(file);
    const split = raw.indexOf("\n");
    if (split < 1 || split === raw.length - 1) return null;
    await fs.utimes(file, new Date(now), new Date(now)).catch(() => undefined);
    return { mimeType: raw.subarray(0, split).toString("utf8"), bytes: raw.subarray(split + 1) };
  } catch {
    return null;
  }
}

/** Saves a clip, then removes what has expired or no longer fits. */
export async function writeCachedSpeech(key: SpeechCacheKey, clip: SpeechClip, now = Date.now()): Promise<void> {
  const file = clipFile(key);
  const tmp = `${file}.${randomUUID()}.tmp`;
  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(tmp, Buffer.concat([Buffer.from(`${clip.mimeType}\n`), clip.bytes]));
    await fs.rename(tmp, file);
    await fs.utimes(file, new Date(now), new Date(now));
    await pruneSpeechCache(path.dirname(file), now);
    // Now and then, also clear expired clips of users who have not generated anything lately.
    if (now - lastSweep >= SWEEP_INTERVAL_MS) {
      lastSweep = now;
      for (const name of await fs.readdir(cacheRoot())) await pruneSpeechCache(path.join(cacheRoot(), name), now);
    }
  } catch (error) {
    await fs.unlink(tmp).catch(() => undefined);
    console.warn("Could not cache a speech clip:", error instanceof Error ? error.message : error);
  }
}

/** Deletes expired files, then the least recently played ones until the folder fits `maxBytes`. */
export async function pruneSpeechCache(folder: string, now = Date.now(), maxBytes = SPEECH_CACHE_MAX_BYTES): Promise<void> {
  const files: { file: string; size: number; used: number }[] = [];
  for (const name of await fs.readdir(folder)) {
    const file = path.join(folder, name);
    const info = await fs.stat(file).catch(() => null);
    if (!info?.isFile()) continue;
    if (now - info.mtimeMs >= SPEECH_CACHE_TTL_MS) await fs.unlink(file).catch(() => undefined);
    else files.push({ file, size: info.size, used: info.mtimeMs });
  }

  let total = 0;
  for (const { file, size } of files.sort((a, b) => b.used - a.used)) {
    total += size;
    if (total > maxBytes) await fs.unlink(file).catch(() => undefined);
  }
}
