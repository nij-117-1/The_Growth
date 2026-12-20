// src/features/tools/rss/lib/fetch-feed.ts
/**
 * Server-side RSS fetching with guardrails: only http/https targets,
 * SSRF protection (blocks loopback/private/link-local addresses), a bounded
 * download size, and a fetch timeout. Returns normalized RssFetchResult.
 */
import { lookup } from "dns/promises";
import { isIP } from "net";
import type { RssFeedConfig, RssFetchResult } from "../types";
import { parseFeedXml } from "./rss-parser";

const MAX_BYTES = 2 * 1024 * 1024; // 2MB cap on feed documents
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 3;

/** True for an IPv4 address in loopback, private, link-local, or unspecified ranges. */
function isBlockedIPv4(address: string): boolean {
  const [a, b] = address.split(".").map(Number);
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return a === 192 && b === 168;
}

/**
 * Returns the IPv4 address inside an IPv4-mapped IPv6 literal such as
 * ::ffff:127.0.0.1. WHATWG URL rewrites the dotted form to hex (::ffff:7f00:1),
 * so both forms are handled.
 */
function mappedIPv4(ipv6: string): string | null {
  const match = /^::ffff:(.+)$/.exec(ipv6);
  if (!match) return null;
  const tail = match[1];
  if (isIP(tail) === 4) return tail;
  const groups = tail.split(":");
  if (groups.length !== 2 || groups.some((group) => !/^[0-9a-f]{1,4}$/.test(group))) return null;
  const value = parseInt(groups[0], 16) * 65536 + parseInt(groups[1], 16);
  return [Math.floor(value / 2 ** 24), Math.floor(value / 65536) % 256, Math.floor(value / 256) % 256, value % 256].join(".");
}

/** True for hostnames/IPs that should never be fetched (SSRF guard). */
function isBlockedHost(host: string): boolean {
  const normalized = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (normalized === "localhost" || normalized.endsWith(".local")) return true;

  const family = isIP(normalized);
  if (family === 4) return isBlockedIPv4(normalized);
  if (family === 6) {
    const mapped = mappedIPv4(normalized);
    if (mapped) return isBlockedIPv4(mapped);
    // Unspecified, loopback, unique-local (fc00::/7), and link-local (fe80::/10).
    return normalized === "::" || normalized === "::1" || /^f[cd]/.test(normalized) || /^fe[89ab]/.test(normalized);
  }
  return false;
}

/** Resolves the hostname and rejects the fetch when it maps to a private IP. */
async function assertSafeTarget(url: URL): Promise<void> {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http(s) feed URLs are allowed.");
  }
  if (isBlockedHost(url.hostname)) {
    throw new Error("Feed URLs pointing to local or private hosts are not allowed.");
  }
  const records = await lookup(url.hostname, { all: true });
  const blocked = records.some((record) => isBlockedHost(record.address));
  if (blocked) {
    throw new Error("Feed URL resolves to a private or loopback address.");
  }
}

/**
 * Fetches a URL, following redirects by hand so every hop passes the SSRF
 * check. Automatic redirects would let a public host bounce us to 127.0.0.1.
 */
async function fetchWithSafeRedirects(start: URL): Promise<Response> {
  let current = start;
  for (let hop = 0; ; hop += 1) {
    let response: Response;
    try {
      response = await fetch(current, { redirect: "manual", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (error) {
      throw new Error(
        `Unable to fetch feed: ${error instanceof Error ? error.message : "network error"}`
      );
    }
    const location = response.headers.get("location");
    if (response.status < 300 || response.status > 399 || !location) return response;
    await response.body?.cancel();
    if (hop >= MAX_REDIRECTS) throw new Error("Feed redirected too many times.");
    current = new URL(location, current);
    await assertSafeTarget(current);
  }
}

/**
 * Fetches and parses a feed. Uses the provided cache when available; skips it
 * when `bypassCache` is true (manual refresh).
 */
export async function fetchFeed(config: RssFeedConfig, bypassCache = false): Promise<RssFetchResult> {
  const { getCachedFeed, setCachedFeed } = await import("./cache");
  const url = new URL(config.url);
  await assertSafeTarget(url);

  if (!bypassCache) {
    const cached = getCachedFeed(config.url);
    if (cached) return cached;
  }

  const response = await fetchWithSafeRedirects(url);

  if (!response.ok) {
    throw new Error(`Feed request failed (${response.status}) for ${config.name}.`);
  }

  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > MAX_BYTES) {
    throw new Error(`Feed for ${config.name} exceeds the ${MAX_BYTES / 1024 / 1024}MB size limit.`);
  }

  const xml = new TextDecoder("utf-8").decode(buffer);
  const result = parseFeedXml(xml, config.id, config.name);
  result.items = result.items
    .map((item) => ({ ...item, feedId: config.id, feedName: config.name }))
    .slice(0, 200);
  setCachedFeed(config.url, result, config.refreshIntervalMinutes);
  return result;
}
