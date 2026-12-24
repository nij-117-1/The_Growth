/**
 * Result links come from scraped or third-party data. Only plain http(s) addresses are shown:
 * no other schemes, and no "user@host" form, which can disguise the real destination.
 */
export function safeHttpUrl(raw: string): { url: string; host: string } | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    return { url: parsed.href, host: parsed.hostname.replace(/^www\./, "") };
  } catch {
    return null;
  }
}
