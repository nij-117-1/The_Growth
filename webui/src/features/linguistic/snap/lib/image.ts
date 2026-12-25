/** Browser-only: shrinks a photo to a JPEG before upload. Re-encoding also drops EXIF data such as location. */
import { MAX_IMAGE_BYTES, MAX_RAW_BYTES } from "@/features/practice/visual-feedback/lib/image-check";

const MAX_EDGE = 2000;

export async function preparePhoto(file: File): Promise<File> {
  if (file.size > MAX_RAW_BYTES) throw new Error("This photo is too large. Choose one under 30 MB.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This file could not be opened. Use a JPEG, PNG or WEBP image.");
  }
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not prepare the photo.");
    // Transparent areas would turn black in JPEG.
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || blob.size > MAX_IMAGE_BYTES) throw new Error("This photo could not be made small enough. Crop it and try again.");
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } finally {
    bitmap.close();
  }
}
