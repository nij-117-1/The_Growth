/** Client helpers that turn an Openverse search result into a File, like an upload. */
import { unwrapAction } from "@/lib/action-result";
import { fetchObservationImageAction, searchObservationImagesAction } from "../actions/image-search";
import type { ImageSearchResult } from "../types";

export interface PickedImage {
  file: File;
  source: ImageSearchResult;
}

/** Busy, detail-rich scenes that make good observation practice. */
const SCENES = [
  "street market",
  "workshop tools",
  "kitchen table",
  "train station platform",
  "office desk",
  "park picnic",
  "city intersection",
  "living room interior",
  "harbour boats",
  "classroom",
];

function fileNameFor(title: string, mimeType: string): string {
  const extension = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "image";
  return `${base}.${extension}`;
}

export async function loadSearchResult(source: ImageSearchResult): Promise<PickedImage> {
  const loaded = unwrapAction(await fetchObservationImageAction({ thumbnailUrl: source.thumbnailUrl }));
  const blob = await (await fetch(loaded.dataUrl)).blob();
  return { file: new File([blob], fileNameFor(source.title, loaded.mimeType), { type: loaded.mimeType }), source };
}

function randomItem<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export async function loadRandomScene(): Promise<PickedImage> {
  const { results } = unwrapAction(await searchObservationImagesAction({ query: randomItem(SCENES) }));
  const pool = [...results];
  // Some thumbnails fail to load; try a few before giving up.
  for (let attempt = 0; attempt < 3 && pool.length > 0; attempt++) {
    const [source] = pool.splice(Math.floor(Math.random() * pool.length), 1);
    try {
      return await loadSearchResult(source);
    } catch {
      // Try another one.
    }
  }
  throw new Error("Could not load a random scene. Try again, or upload your own image.");
}
