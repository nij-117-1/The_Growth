/** Turns a chat stream error into one readable line. The body may be `{error}` or a serialised Error. */
export function errorText(error: Error): string {
  try {
    const parsed = JSON.parse(error.message) as { error?: unknown; message?: unknown };
    const message = parsed.error ?? parsed.message;
    if (typeof message === "string" && message) return message;
  } catch {
    // Plain text, not JSON.
  }
  return error.message || "Something went wrong. Try again.";
}
