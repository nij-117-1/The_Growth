/**
 * Browser helpers for the image being observed. Large photos are scaled down before they are sent, which
 * keeps the upload and the model call small. Vision models do not need more than this to see fine detail.
 */

const MAX_EDGE_PX = 2048;
const MAX_RAW_BYTES = 2 * 1024 * 1024;

function readDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(blob);
  });
}

export async function imageToDataUrl(file: File): Promise<string> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This image cannot be opened. Use a PNG, JPG, or WEBP file.");
  }
  const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
  const supported = /^image\/(png|jpeg|webp|gif)$/.test(file.type);
  if (scale === 1 && file.size <= MAX_RAW_BYTES && supported) {
    bitmap.close();
    return readDataUrl(file);
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return readDataUrl(file);
  }
  // JPEG has no transparency: paint white first so transparent diagrams stay readable.
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.9);
}
