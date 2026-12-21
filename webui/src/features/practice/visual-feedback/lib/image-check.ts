// src/features/practice/visual-feedback/lib/image-check.ts
/**
 * Image checks shared by the browser (fast feedback) and the Server Action (the real check).
 * The server also looks at the first bytes, so a renamed file or a wrong MIME type is refused.
 */
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
/** Largest image the server accepts. The browser resizes phone photos below this first. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
/** Largest file the browser will try to read before resizing. */
export const MAX_RAW_BYTES = 30 * 1024 * 1024;

const SIGNATURES: { type: (typeof ALLOWED_IMAGE_TYPES)[number]; test: (b: Uint8Array) => boolean }[] = [
  { type: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: "image/png", test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    type: "image/webp",
    test: (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
];

/** Returns the real image type from the first bytes, or null when it is not a JPEG, PNG or WEBP. */
export function sniffImageType(head: Uint8Array): (typeof ALLOWED_IMAGE_TYPES)[number] | null {
  return SIGNATURES.find((signature) => signature.test(head))?.type ?? null;
}

/** Returns an error message, or null when the declared type and size are acceptable. */
export function checkImageMeta(type: string, size: number, maxBytes = MAX_IMAGE_BYTES): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(type)) return "Use a JPEG, PNG or WEBP image.";
  if (size <= 0) return "This image is empty.";
  if (size > maxBytes) return `This image is too large. Keep it under ${Math.round(maxBytes / (1024 * 1024))} MB.`;
  return null;
}

/** Checks the type the file claims, its size, and its real format. Returns { error } or { type }. */
export function checkImageBytes(
  declaredType: string,
  bytes: Uint8Array,
): { error: string } | { type: (typeof ALLOWED_IMAGE_TYPES)[number] } {
  const meta = checkImageMeta(declaredType, bytes.length);
  if (meta) return { error: meta };
  const real = sniffImageType(bytes);
  if (!real) return { error: "This file is not a valid JPEG, PNG or WEBP image." };
  return { type: real };
}

/** True for a small JPEG data URL made by the browser. Anything else is dropped, never stored. */
export function isSafeThumbnail(value: unknown, maxChars: number): value is string {
  return typeof value === "string" && value.length <= maxChars && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value);
}
