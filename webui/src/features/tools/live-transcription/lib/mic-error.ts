/** Plain explanations for the ways starting the microphone can fail. */
export function micErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Microphone access is blocked. Allow it from the icon in the browser's address bar (and in your system's privacy settings), then press Record again.";
  }
  if (name === "NotFoundError") return "No microphone was found. Connect one and press Record again.";
  if (name === "NotReadableError" || name === "AbortError") {
    return "The microphone could not be opened. Another app may be using it. Close that app and try again.";
  }
  return "Could not start the microphone. Reload the page and try again.";
}
