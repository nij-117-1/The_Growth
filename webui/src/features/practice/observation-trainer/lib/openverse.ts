// src/features/practice/observation-trainer/lib/openverse.ts
/**
 * Server-side client for Openverse, an index of openly licensed images. Only
 * api.openverse.org is contacted: the search endpoint, and the thumbnail
 * endpoint for the image the user picks. Other hosts are never fetched, so the
 * server cannot be pointed at arbitrary URLs.
 */
import { z } from "zod";
import { UserFacingError } from "@/lib/action-result";
import { ImageSearchResultSchema, type ImageSearchResult, type LoadedImage } from "../types";

const SEARCH_URL = "https://api.openverse.org/v1/images/";
const THUMBNAIL_PATH = /^\/v1\/images\/[A-Za-z0-9-]+\/thumb\/?$/;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 10_000;
const USER_AGENT = "TheGrowth-ObservationTrainer/1.0 (educational app)";
// Openverse answers 406 to narrow Accept values (for example image/* on the search endpoint), so send */*.
const ANY_ACCEPT = "*/*";

const OpenverseImageSchema = z.object({
  id: z.string(),
  title: z.string().nullish(),
  creator: z.string().nullish(),
  license: z.string(),
  license_version: z.string().nullish(),
  thumbnail: z.string().nullish(),
  foreign_landing_url: z.string().nullish(),
  width: z.number().nullish(),
  height: z.number().nullish(),
});

const OpenverseSearchSchema = z.object({
  results: z.array(z.unknown()),
});

/** Human-readable licence, for example "CC BY SA 2.0" or "CC0 1.0". */
function formatLicense(license: string, version: string | null): string {
  const key = license.toLowerCase();
  if (key === "pdm") return "Public Domain";
  if (key === "cc0") return `CC0 ${version ?? "1.0"}`;
  return `CC ${key.toUpperCase().replace(/-/g, " ")}${version ? ` ${version}` : ""}`;
}

/** Maps one raw Openverse item to the app's result shape. Returns null when it is unusable. */
function toResult(raw: z.infer<typeof OpenverseImageSchema>): ImageSearchResult | null {
  const parsed = ImageSearchResultSchema.safeParse({
    id: raw.id,
    title: raw.title?.trim() || "Untitled image",
    creator: raw.creator?.trim() || null,
    license: formatLicense(raw.license, raw.license_version ?? null),
    thumbnailUrl: raw.thumbnail,
    sourceUrl: raw.foreign_landing_url,
    width: raw.width ?? null,
    height: raw.height ?? null,
  });
  return parsed.success ? parsed.data : null;
}

/** Calls an Openverse URL with a timeout and a generic User-Agent. Throws a readable error. */
async function request(url: string, accept: string, redirect: RequestRedirect): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: accept, "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect,
      cache: "no-store",
    });
  } catch (error) {
    throw new Error(`Unable to reach the image index: ${error instanceof Error ? error.message : "network error"}`);
  }
  if (response.status === 429) throw new UserFacingError("The image index is busy. Wait a minute and try again.");
  if (!response.ok) throw new UserFacingError(`Image index request failed (HTTP ${response.status}).`);
  return response;
}

/** Searches openly licensed images. Returns only items with a usable thumbnail and source link. */
export async function searchOpenverseImages(query: string, pageSize = 12): Promise<ImageSearchResult[]> {
  const url = new URL(SEARCH_URL);
  url.searchParams.set("q", query);
  url.searchParams.set("page_size", String(pageSize));
  url.searchParams.set("mature", "false");

  const response = await request(url.toString(), ANY_ACCEPT, "follow");
  const body = OpenverseSearchSchema.safeParse(await response.json());
  if (!body.success) throw new UserFacingError("The image index returned an unexpected response.");

  return body.data.results.flatMap((item) => {
    const raw = OpenverseImageSchema.safeParse(item);
    const result = raw.success ? toResult(raw.data) : null;
    return result ? [result] : [];
  });
}

/** Only Openverse thumbnail links on https://api.openverse.org are accepted. */
function parseThumbnailUrl(value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new UserFacingError("Invalid image link.");
  }
  const allowed =
    url.protocol === "https:" &&
    url.hostname === "api.openverse.org" &&
    url.port === "" &&
    !url.username &&
    !url.password &&
    THUMBNAIL_PATH.test(url.pathname);
  if (!allowed) throw new UserFacingError("Only images from the image index can be loaded.");
  return url;
}

/** Downloads the chosen thumbnail and returns it as a data URL, checking type and size. */
export async function fetchOpenverseThumbnail(thumbnailUrl: string): Promise<LoadedImage> {
  const url = parseThumbnailUrl(thumbnailUrl);
  const response = await request(url.toString(), ANY_ACCEPT, "error");

  const mimeType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) throw new UserFacingError("That image type is not supported. Pick another image.");

  const declared = Number(response.headers.get("content-length") ?? "0");
  if (declared > MAX_IMAGE_BYTES) throw new UserFacingError("That image is too large. Pick another image.");

  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new UserFacingError("That image is too large. Pick another image.");

  return { mimeType, dataUrl: `data:${mimeType};base64,${bytes.toString("base64")}` };
}
