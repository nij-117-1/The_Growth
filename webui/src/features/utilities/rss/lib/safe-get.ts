/**
 * HTTP GET for untrusted URLs (feed addresses typed by a user).
 * Only public http(s) hosts are reached. The address is checked inside the
 * socket's own DNS lookup, so a name cannot pass the check and then resolve to
 * a private address when the connection opens (DNS rebinding). Redirects are
 * followed by hand, the download is size capped, and one deadline covers it all.
 */
import { lookup } from "node:dns";
import http, { type IncomingMessage } from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";

const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 4;

/** A failure whose message is safe and useful to show to the user. */
export class FeedError extends Error {}

const PRIVATE = "Feed addresses on local or private networks are not allowed.";

const blockedV4 = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const) {
  blockedV4.addSubnet(address, prefix, "ipv4");
}

// IPv6 is allowed only inside global unicast, minus tunnel and documentation ranges.
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
const specialV6 = new BlockList();
specialV6.addSubnet("2001::", 32, "ipv6");
specialV6.addSubnet("2001:db8::", 32, "ipv6");
specialV6.addSubnet("2002::", 16, "ipv6");
const mappedV6 = new BlockList();
mappedV6.addSubnet("::ffff:0:0", 96, "ipv6");

/** True for any IP address that is not a normal public one. */
export function isBlockedAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return blockedV4.check(address, "ipv4");
  if (family !== 6) return true;
  // BlockList matches IPv4-mapped IPv6 addresses against the IPv4 rules.
  if (mappedV6.check(address, "ipv6")) return blockedV4.check(address, "ipv6");
  return !globalV6.check(address, "ipv6") || specialV6.check(address, "ipv6");
}

/** Rejects a URL before any network traffic: scheme, credentials, literal or local hosts. */
function assertAllowedUrl(url: URL): void {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new FeedError("Only http and https feed addresses are allowed.");
  }
  if (url.username || url.password) {
    throw new FeedError("Feed addresses with a user name or password are not supported.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  if (host === "localhost" || /\.(localhost|local|internal)$/.test(host) || (isIP(host) && isBlockedAddress(host))) {
    throw new FeedError(PRIVATE);
  }
}

const guardedLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, records) => {
    if (error) return callback(error, "");
    if (records.length === 0 || records.some((record) => isBlockedAddress(record.address))) {
      return callback(new FeedError(PRIVATE), "");
    }
    if (options.all) return callback(null, records);
    callback(null, records[0].address, records[0].family);
  });
};

function open(url: URL, signal: AbortSignal): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const request = client.get(
      url,
      {
        agent: false,
        lookup: guardedLookup,
        signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; RSSReader/1.0)",
          accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5",
          "accept-encoding": "gzip, deflate, br",
        },
      },
      resolve
    );
    request.on("error", reject);
  });
}

async function readBody(response: IncomingMessage): Promise<Buffer> {
  const encoding = response.headers["content-encoding"]?.trim().toLowerCase();
  const decoder =
    encoding === "gzip" ? createGunzip() : encoding === "deflate" ? createInflate() : encoding === "br" ? createBrotliDecompress() : null;
  if (decoder) response.on("error", (error) => decoder.destroy(error));
  const stream = decoder ? response.pipe(decoder) : response;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of stream as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new FeedError(`The feed is larger than ${MAX_BYTES / 1024 / 1024} MB.`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** Decodes using the charset from the header or the XML declaration, else UTF-8. */
function decode(body: Buffer, contentType: string): string {
  const label =
    /charset=["']?([\w.:-]+)/i.exec(contentType)?.[1] ??
    /^[^>]*encoding=["']([\w.:-]+)["']/i.exec(body.subarray(0, 200).toString("latin1"))?.[1];
  try {
    return new TextDecoder(label ?? "utf-8").decode(body);
  } catch {
    return new TextDecoder("utf-8").decode(body);
  }
}

/** Downloads a public text document. Returns the text and the URL it came from. */
export async function safeGet(start: string): Promise<{ text: string; url: string }> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    let current = new URL(start);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      assertAllowedUrl(current);
      const response = await open(current, signal);
      const status = response.statusCode ?? 0;
      const location = response.headers.location;
      if (status >= 300 && status <= 399 && location) {
        response.destroy();
        current = new URL(location, current);
        continue;
      }
      if (status < 200 || status > 299) {
        response.destroy();
        throw new FeedError(`The site answered with an error (${status}). Check the feed address.`);
      }
      try {
        const body = await readBody(response);
        return { text: decode(body, response.headers["content-type"] ?? ""), url: current.href };
      } finally {
        response.destroy();
      }
    }
    throw new FeedError("The feed redirected too many times.");
  } catch (error) {
    if (error instanceof FeedError) throw error;
    if (signal.aborted) throw new FeedError("The site took too long to answer. Try again later.");
    console.error("[RSS] Request failed:", error);
    throw new FeedError("Could not reach that address. Check the spelling and try again.");
  }
}
