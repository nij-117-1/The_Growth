// src/features/tools/lib/prepare-image.ts
/**
 * Browser-side photo preparation for the upload tools. Phone photos are often
 * 4-12 MB and sometimes HEIC; the model needs neither. Files that are already
 * small enough are passed through unchanged. Larger or non-JPEG/PNG/WEBP images
 * are scaled down to a JPEG with a long edge of MAX_EDGE_PX.
 */

const MAX_EDGE_PX = 1600;
const JPEG_QUALITY = 0.85;
const PASS_THROUGH_BYTES = 1024 * 1024;
const PASS_THROUGH_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export const UNREADABLE_IMAGE_MESSAGE =
  "This photo format can't be read on this device. Choose a JPEG or PNG instead.";

export async function prepareImageForUpload(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File must be an image.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(UNREADABLE_IMAGE_MESSAGE);
  }

  const longEdge = Math.max(bitmap.width, bitmap.height);
  const alreadySmall =
    PASS_THROUGH_TYPES.has(file.type) && file.size <= PASS_THROUGH_BYTES && longEdge <= MAX_EDGE_PX;
  if (alreadySmall) {
    bitmap.close();
    return file;
  }

  const scale = Math.min(1, MAX_EDGE_PX / longEdge);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error(UNREADABLE_IMAGE_MESSAGE);
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY)
  );
  if (!blob) {
    throw new Error(UNREADABLE_IMAGE_MESSAGE);
  }

  const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
}
