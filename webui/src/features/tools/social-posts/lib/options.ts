// src/features/tools/social-posts/lib/options.ts
/**
 * Platform presets for the Social Posts generator. Random picks one preset on the server, and
 * "Other / Custom" lets the user type any platform.
 */
import { presetOptions, withRandom } from "@/lib/random-choice";

export const platformOptions = withRandom(
  presetOptions(["LinkedIn", "X", "Instagram", "Facebook", "TikTok", "Threads", "YouTube"]),
);
