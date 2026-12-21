// src/features/practice/visual-feedback/lib/thumbnail.ts
/** Browser-only: makes a tiny JPEG data URL to keep next to a critique. Returns "" on any failure. */
import { THUMBNAIL_MAX_CHARS } from "../types";

const EDGES = [96, 72, 56];

export async function makeThumbnail(file: File): Promise<string> {
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const long = Math.max(bitmap.width, bitmap.height);
      for (const edge of EDGES) {
        const scale = Math.min(1, edge / long);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext("2d");
        if (!context) return "";
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const url = canvas.toDataURL("image/jpeg", 0.6);
        if (url.length <= THUMBNAIL_MAX_CHARS) return url;
      }
      return "";
    } finally {
      bitmap.close();
    }
  } catch {
    return "";
  }
}
