// src/features/notes/lib/notes-root.ts
/**
 * Resolves the signed-in user's notes folder:
 *   DATA_DIR/user-data/<username>/notes/
 * The username comes from the authenticated session, never from the client.
 * Server-only.
 */
import "server-only";
import { promises as fs } from "node:fs";
import { dataPath } from "@/lib/data-dir";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

const SAFE_USERNAME = /^[A-Za-z0-9_.-]{1,64}$/;

export async function currentNotesRoot(): Promise<string> {
  const { username } = await validateIdentity();
  if (!SAFE_USERNAME.test(username) || username === "." || username === "..") {
    throw new Error("Invalid username for notes.");
  }
  const root = dataPath("user-data", username, "notes");
  await fs.mkdir(root, { recursive: true });
  return root;
}
