/** Turns a thrown error into a plain message a Server Action can return to the browser. */
export function toPlainError(error: unknown, fallback: string): string {
  // File system errors carry server paths in their message; never send those out.
  if (!(error instanceof Error) || "code" in error || error.message.includes("/")) return fallback;
  return error.message;
}
