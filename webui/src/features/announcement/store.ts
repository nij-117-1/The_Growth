/** The one workspace announcement an admin can show on every dashboard. */
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { dataPath } from "@/lib/data-dir";

export interface Announcement {
  markdown: string;
  updatedAt: string;
  updatedBy: string;
}

const file = () => dataPath("announcement.json");

export async function readAnnouncement(): Promise<Announcement | null> {
  try {
    const value = JSON.parse(await fs.readFile(file(), "utf8")) as Partial<Announcement>;
    return typeof value.markdown === "string" && value.markdown.trim() ? (value as Announcement) : null;
  } catch {
    return null;
  }
}

export async function writeAnnouncement(value: Announcement): Promise<void> {
  await fs.mkdir(path.dirname(file()), { recursive: true });
  await fs.writeFile(file(), JSON.stringify(value, null, 2), "utf8");
}
