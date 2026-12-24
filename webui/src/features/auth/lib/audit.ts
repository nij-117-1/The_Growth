/** Append-only record of security and admin changes, one JSON object per line. */
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { dataPath } from "@/lib/data-dir";

export interface AuditEntry {
  at: string;
  actor: string;
  action: string;
  target?: string;
  detail?: string;
}

const file = () => dataPath("admin-audit.jsonl");

/** Never throws: a logging failure must not undo or hide a change that already happened. */
export async function recordAudit(entry: Omit<AuditEntry, "at">): Promise<void> {
  try {
    await fs.mkdir(path.dirname(file()), { recursive: true });
    await fs.appendFile(file(), `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`, "utf8");
  } catch (error) {
    console.error("[AUDIT] Could not write entry:", error);
  }
}

/** Newest first. */
export async function readAudit(limit = 50): Promise<AuditEntry[]> {
  try {
    const lines = (await fs.readFile(file(), "utf8")).trim().split("\n").slice(-limit).reverse();
    return lines.flatMap((line) => {
      try {
        return [JSON.parse(line) as AuditEntry];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}
