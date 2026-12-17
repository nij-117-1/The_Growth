// src/features/notes/lib/assets.ts
/**
 * Image attachments for notes. Images are stored in <notes root>/assets/ as
 * real files. Only raster formats are accepted (no SVG, which can carry
 * scripts). Server-only.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { absoluteFor, assertNoSymlinks, cleanSegment } from "./paths";

export const ASSET_DIR = "assets";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const TYPES: Record<string, { ext: string; mime: string }> = {
  "image/png": { ext: ".png", mime: "image/png" },
  "image/jpeg": { ext: ".jpg", mime: "image/jpeg" },
  "image/gif": { ext: ".gif", mime: "image/gif" },
  "image/webp": { ext: ".webp", mime: "image/webp" },
};

export function mimeForAsset(rel: string): string | null {
  const ext = path.extname(rel).toLowerCase();
  const hit = Object.values(TYPES).find((t) => t.ext === ext || (ext === ".jpeg" && t.ext === ".jpg"));
  return hit?.mime ?? null;
}

/** Stores an uploaded image and returns its root-relative path ("assets/<file>"). */
export async function saveImage(root: string, originalName: string, mime: string, base64: string): Promise<string> {
  const type = TYPES[mime];
  if (!type) throw new Error("Only PNG, JPEG, GIF and WebP images can be added.");
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length === 0) throw new Error("The image is empty.");
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error("Images must be 5 MB or smaller.");

  const stem = originalName.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 40) || "image";
  const fileName = `${Date.now()}-${stem}-${randomUUID().slice(0, 8)}${type.ext}`;
  const dirAbs = absoluteFor(root, [ASSET_DIR]);
  await fs.mkdir(dirAbs, { recursive: true });
  await assertNoSymlinks(root, dirAbs);
  await fs.writeFile(path.join(dirAbs, cleanSegment(fileName)), bytes, { flag: "wx" });
  return `${ASSET_DIR}/${fileName}`;
}

/** Reads an image that lives under assets/. Rejects anything else. */
export async function readImage(root: string, rel: string): Promise<{ bytes: Buffer; mime: string }> {
  const segments = rel.split("/");
  if (segments.length !== 2 || segments[0] !== ASSET_DIR) throw new Error("Not an image in this notes folder.");
  const mime = mimeForAsset(rel);
  if (!mime) throw new Error("Unsupported image type.");
  const abs = absoluteFor(root, segments.map(cleanSegment));
  await assertNoSymlinks(root, abs);
  const stat = await fs.stat(abs);
  if (!stat.isFile() || stat.size > MAX_IMAGE_BYTES) throw new Error("Image not found.");
  return { bytes: await fs.readFile(abs), mime };
}
