/** Copy / Download text for a set of suggestions. Pure. */
import type { CreativeAssetResponse } from "../types";

export function assetsToMarkdown(result: CreativeAssetResponse): string {
  const items = result.suggestions.map(
    (item, index) => `${index + 1}. **${item.suggestion}**: ${item.explanation.trim()}`,
  );
  return `# ${result.task_type ?? "Creative assets"} (AI-generated)\n\n${items.join("\n")}\n`;
}
