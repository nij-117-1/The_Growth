// src/lib/data-dir.ts
/**
 * Single place that decides where the webui keeps its JSON and database files.
 *
 * - DATA_DIR sets the root folder. Relative paths resolve against the webui
 *   project root. Default: ./data.
 * - Some features also have their own variable (for example USERS_JSON_PATH).
 *   When that variable is set it wins; otherwise the file lives under DATA_DIR.
 *
 * Server-only: these helpers use the filesystem path, never the browser.
 */
import path from "node:path";

export function dataDir(): string {
  const configured = process.env.DATA_DIR?.trim();
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured || "data");
}

/** A path inside the data folder, e.g. dataPath("tutor", "prompts"). */
export function dataPath(...segments: string[]): string {
  return path.join(dataDir(), ...segments);
}

/**
 * A feature's own env variable if it is set, otherwise a path under the data
 * folder. Use it for files that have a dedicated override variable.
 */
export function dataLocationFromEnv(envVar: string, ...segments: string[]): string {
  const configured = process.env[envVar]?.trim();
  return configured
    ? path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured)
    : dataPath(...segments);
}
