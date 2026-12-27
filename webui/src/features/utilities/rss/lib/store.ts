// src/features/utilities/rss/lib/store.ts
/**
 * JSON file persistence for the RSS feed provider configuration.
 * Mirrors the pages-db.ts pattern: reads/writes an array of RssFeedConfig
 * from a server-side JSON file whose path comes from RSS_FEEDS_JSON_PATH
 * (default: DATA_DIR/rss-feeds.json) and is never exposed to the browser.
 */
import { dataLocationFromEnv } from "@/lib/data-dir";
import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { RssFeedConfigSchema, type RssFeedConfig } from "../types";

function storePath(): string {
  return dataLocationFromEnv("RSS_FEEDS_JSON_PATH", "rss-feeds.json");
}

/**
 * Reads all configured feed providers. Returns [] only when the file does not
 * exist. A file that cannot be parsed throws, so a later save cannot silently
 * overwrite it with an empty list.
 */
export async function readFeeds(): Promise<RssFeedConfig[]> {
  const filePath = storePath();
  let raw: string;
  try {
    raw = await fs.readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  if (!raw.trim()) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("RSS feed config is not a list.");
  return parsed.filter((entry): entry is RssFeedConfig => {
    const result = RssFeedConfigSchema.safeParse(entry);
    return result.success;
  });
}

/** Writes the full list of feed providers via a temp file and rename. */
export async function writeFeeds(configs: RssFeedConfig[]): Promise<void> {
  const filePath = storePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${randomUUID()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(configs, null, 2), "utf8");
  await fs.rename(tempPath, filePath);
}

let queue: Promise<unknown> = Promise.resolve();

/** Runs read-change-write one at a time, so quick edits do not overwrite each other. */
export function updateFeeds<T>(change: (feeds: RssFeedConfig[]) => { feeds: RssFeedConfig[]; result: T }): Promise<T> {
  const run = queue.then(async () => {
    const { feeds, result } = change(await readFeeds());
    await writeFeeds(feeds);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}
