// src/features/learning/arxiv/lib/arxiv-id.ts
/**
 * Reads an arXiv id from text the user typed or pasted. Pure, so it runs in plain Node tests.
 * Only arxiv.org links are accepted. The returned id never has a version suffix.
 */

const NEW_ID = String.raw`\d{4}\.\d{4,5}`;
const OLD_ID = String.raw`[a-z]+(?:-[a-z]+)*(?:\.[A-Z]{2})?/\d{7}`;
const ID_PATTERN = new RegExp(`^(${NEW_ID}|${OLD_ID})(?:v\\d+)?$`);

const ARXIV_HOSTS = new Set(["arxiv.org", "www.arxiv.org", "export.arxiv.org"]);

/** Returns the id without version, or null when the text is not an arXiv id or arxiv.org link. */
export function parseArxivId(raw: string): string | null {
  let text = raw.trim();
  if (!text) return null;

  if (/^https?:\/\//i.test(text)) {
    let url: URL;
    try {
      url = new URL(text);
    } catch {
      return null;
    }
    if (!ARXIV_HOSTS.has(url.hostname.toLowerCase())) return null;
    const match = /^\/(?:abs|pdf|html)\/(.+?)\/?$/.exec(url.pathname);
    if (!match) return null;
    text = match[1].replace(/\.pdf$/i, "");
  } else {
    text = text.replace(/^arxiv:\s*/i, "");
  }

  const found = ID_PATTERN.exec(text);
  return found ? found[1] : null;
}
