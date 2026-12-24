/** Approximate post length limits, in characters. Platforms without a practical limit are left out. */
const LIMITS: Record<string, number> = {
  x: 280,
  twitter: 280,
  threads: 500,
  instagram: 2200,
  linkedin: 3000,
  tiktok: 4000,
  youtube: 5000,
};

/** Limit for a platform name, or null when it is unknown (custom platforms, old results). */
export function platformLimit(platform: string | undefined): number | null {
  return LIMITS[platform?.trim().toLowerCase() ?? ""] ?? null;
}

/** Counts characters, so an emoji is one and not two. */
export function characterCount(text: string): number {
  return [...text].length;
}
