// src/features/practice/observation-trainer/actions/image-search.ts
/**
 * Server Actions for finding an image on the web to observe. Both require a signed-in user, so the
 * server cannot be used as an anonymous proxy. Only Openverse is contacted (see lib/openverse.ts).
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { fetchOpenverseThumbnail, searchOpenverseImages } from "../lib/openverse";
import {
  FetchImageRequestSchema,
  ImageSearchRequestSchema,
  type FetchImageRequest,
  type ImageSearchRequest,
  type ImageSearchResponse,
  type LoadedImage,
} from "../types";

export async function searchObservationImagesAction(
  input: ImageSearchRequest,
): Promise<ActionResult<ImageSearchResponse>> {
  // Outside safeAction: validateIdentity may call redirect(), which safeAction would swallow.
  await validateIdentity();
  return safeAction(async () => {
    const parsed = ImageSearchRequestSchema.safeParse(input);
    if (!parsed.success) {
      throw new UserFacingError(parsed.error.issues.map((issue) => issue.message).join(", "));
    }
    const results = await searchOpenverseImages(parsed.data.query);
    return { query: parsed.data.query, results };
  });
}

export async function fetchObservationImageAction(input: FetchImageRequest): Promise<ActionResult<LoadedImage>> {
  // Outside safeAction: validateIdentity may call redirect(), which safeAction would swallow.
  await validateIdentity();
  return safeAction(async () => {
    const parsed = FetchImageRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Invalid image link.");
    return fetchOpenverseThumbnail(parsed.data.thumbnailUrl);
  });
}
