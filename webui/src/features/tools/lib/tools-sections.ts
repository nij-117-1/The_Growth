// src/features/tools/lib/tools-sections.ts
/**
 * Tools area groups. Read by the Tools sidebar (src/config/navigation-areas.ts)
 * and the Tools All page, so both always match. Edit this file to regroup tools.
 */
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { visionConverterTools } from "@/features/tools/lib/vision-converter-tools";
import { diagramTools } from "@/features/tools/lib/diagram-tools";
import { chartsTools } from "@/features/tools/lib/charts-tools";
import { socialPostsTools } from "@/features/tools/lib/social-posts-tools";
import { creativeAssetsTools } from "@/features/tools/lib/creative-assets-tools";
import { promptGeneratorTools } from "@/features/tools/lib/prompt-generator-tools";
import { aiDetectorTools } from "@/features/tools/lib/ai-detector-tools";
import { markdownViewerTools } from "@/features/tools/lib/markdown-viewer-tools";
import { liveTranscriptionTools } from "@/features/tools/lib/live-transcription-tools";
import { webSearchTools } from "@/features/tools/lib/web-search-tools";
import { rssTools } from "@/features/tools/rss/lib/rss-tools";
import { ingredientsTools } from "@/features/tools/lib/ingredients-tools";
import { nutritionTools } from "@/features/tools/lib/nutrition-tools";
import { foodDiaryTools } from "@/features/tools/lib/food-diary-tools";
import { recipeFinderTools } from "@/features/tools/lib/recipe-finder-tools";
import { practicalTools } from "@/features/tools/lib/practical-tools";
import { speechTools, writingTools } from "@/features/tools/lib/productivity-tools";

export const toolsSections: ToolSection[] = [
  { id: "visual", label: "Visual", tools: [...visionConverterTools, ...diagramTools, ...chartsTools] },
  {
    id: "content",
    label: "Content",
    tools: [
      ...socialPostsTools,
      ...creativeAssetsTools,
      ...promptGeneratorTools,
      ...aiDetectorTools,
      ...markdownViewerTools,
      ...liveTranscriptionTools,
    ],
  },
  { id: "writing", label: "Writing", tools: writingTools },
  { id: "speech", label: "Speech", tools: speechTools },
  { id: "search", label: "Search", tools: webSearchTools },
  { id: "reading", label: "Reading", tools: rssTools },
  { id: "lifestyle", label: "Lifestyle", tools: [...foodDiaryTools, ...ingredientsTools, ...nutritionTools, ...recipeFinderTools] },
  { id: "everyday", label: "Everyday life", tools: practicalTools },
];
