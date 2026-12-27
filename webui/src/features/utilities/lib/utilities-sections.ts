// src/features/utilities/lib/utilities-sections.ts
/**
 * Utilities area groups. Read by the Utilities sidebar (src/config/navigation-areas.ts)
 * and the Utilities page, so both always match. Edit this file to regroup utilities.
 * Each app's entry lives in its own folder under src/features/utilities/<app>/lib/catalog.ts.
 */
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { visionConverterTools } from "@/features/utilities/vision-converter/lib/catalog";
import { diagramTools } from "@/features/utilities/diagram/lib/catalog";
import { chartsTools } from "@/features/utilities/charts/lib/catalog";
import { aiDetectorTools } from "@/features/utilities/ai-detector/lib/catalog";
import { markdownViewerTools } from "@/features/utilities/markdown-viewer/lib/catalog";
import { liveTranscriptionTools } from "@/features/utilities/live-transcription/lib/catalog";
import { webSearchTools } from "@/features/utilities/web-search/lib/catalog";
import { rssTools } from "@/features/utilities/rss/lib/catalog";
import { speechTools } from "@/features/tools/lib/productivity-tools";

export const utilitiesSections: ToolSection[] = [
  { id: "visual", label: "Visual", tools: [...visionConverterTools, ...diagramTools, ...chartsTools] },
  {
    id: "content",
    label: "Content",
    tools: [
      ...aiDetectorTools,
      ...markdownViewerTools,
      ...liveTranscriptionTools,
    ],
  },
  { id: "speech", label: "Speech", tools: speechTools },
  { id: "search", label: "Search", tools: webSearchTools },
  { id: "reading", label: "Reading", tools: rssTools },
];
