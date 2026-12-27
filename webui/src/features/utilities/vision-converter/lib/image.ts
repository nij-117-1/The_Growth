// src/features/utilities/vision-converter/lib/image.ts
/**
 * Browser-side image preparation. The web equivalent of the RN resizeImage(): the longest side is
 * capped at 1024px and the image is re-encoded as JPEG, so the upload stays small and the model
 * gets the same input as the RN app and the grader. Runs in the browser only (uses canvas).
 */
import type { VisionImage } from "../types";

export const MAX_IMAGE_DIMENSION = 1024;
/** Keeps the base64 payload under Next's default 1 MB server-action body limit. */
export const MAX_BASE64_CHARS = 900_000;
const JPEG_QUALITIES = [0.7, 0.5, 0.35] as const;

export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image. Try another one."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.readAsDataURL(blob);
  });
}

function encodeCanvas(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not read the selected image. Try another one."))),
      "image/jpeg",
      quality,
    );
  });
}

export async function prepareImageForModel(file: File): Promise<VisionImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Could not load the image. Try a PNG, JPG, or WEBP file.");
  }

  const size = fitWithin(bitmap.width, bitmap.height, MAX_IMAGE_DIMENSION);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the image in this browser.");
  // JPEG has no alpha channel. A white base keeps transparent PNG areas from turning black.
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, size.width, size.height);
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  for (const quality of JPEG_QUALITIES) {
    const base64 = await blobToBase64(await encodeCanvas(canvas, quality));
    if (base64.length <= MAX_BASE64_CHARS) return { mimeType: "image/jpeg", base64 };
  }
  throw new Error("This image is too large even after resizing. Try a smaller image.");
}
