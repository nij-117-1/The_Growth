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
import { flexibleWriterTools } from "@/features/tools/lib/flexible-writer-tools";
import { promptGeneratorTools } from "@/features/tools/lib/prompt-generator-tools";
import { aiDetectorTools } from "@/features/tools/lib/ai-detector-tools";
import { markdownViewerTools } from "@/features/tools/lib/markdown-viewer-tools";
import { liveTranscriptionTools } from "@/features/tools/lib/live-transcription-tools";
import { webSearchTools } from "@/features/tools/lib/web-search-tools";
import { rssTools } from "@/features/tools/rss/lib/rss-tools";
import { ingredientsTools } from "@/features/tools/lib/ingredients-tools";
import { nutritionTools } from "@/features/tools/lib/nutrition-tools";
import { recipeFinderTools } from "@/features/tools/lib/recipe-finder-tools";
import { assistantTools, productivityTools, speechTools, writingTools } from "@/features/tools/lib/productivity-tools";

export const toolsSections: ToolSection[] = [
  { id: "visual", label: "Visual", tools: [...visionConverterTools, ...diagramTools, ...chartsTools] },
  {
    id: "content",
    label: "Content",
    tools: [
      ...socialPostsTools,
      ...creativeAssetsTools,
      ...flexibleWriterTools,
      ...promptGeneratorTools,
      ...aiDetectorTools,
      ...markdownViewerTools,
      ...liveTranscriptionTools,
    ],
  },
  { id: "assistant", label: "Assistant", tools: assistantTools },
  { id: "productivity", label: "Productivity", tools: productivityTools },
  { id: "writing", label: "Writing", tools: writingTools },
  { id: "speech", label: "Speech", tools: speechTools },
  { id: "search", label: "Search", tools: webSearchTools },
  { id: "reading", label: "Reading", tools: rssTools },
  { id: "lifestyle", label: "Lifestyle", tools: [...ingredientsTools, ...nutritionTools, ...recipeFinderTools] },
];
