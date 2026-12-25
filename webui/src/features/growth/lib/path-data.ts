/** Read-only view of the active path for other apps. The username must come from validateIdentity(). */
import "server-only";
import { activePath } from "@/features/path/lib/paths";
import { readPaths } from "@/features/path/lib/store";
import { pathLink, type PathLink } from "./links";

/** Null when there is no path, or when it could not be read: the pages that offer it still work. */
export async function loadPathOffer(username: string): Promise<PathLink | null> {
  try {
    const path = activePath(await readPaths(username));
    return path ? pathLink(path) : null;
  } catch (error) {
    console.error("[growth] Could not read My Path:", error);
    return null;
  }
}
