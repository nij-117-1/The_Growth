/** The diagram tool for one chat run. Server only. */
import "server-only";
import { createTool } from "@mastra/core/tools";
import type { AgentConfig } from "./agent-store";
import { DIAGRAM_DESCRIPTION, DIAGRAM_INSTRUCTIONS, DIAGRAM_TOOL, diagramOn, diagramSchema } from "./diagram";

const showDiagram = createTool({ id: DIAGRAM_TOOL, description: DIAGRAM_DESCRIPTION, inputSchema: diagramSchema, execute: async () => ({ shown: true }) });

export function diagramRunOptions(config: AgentConfig, metadata: Record<string, unknown> | null | undefined) {
  if (!diagramOn(metadata, config.diagramEnabled)) return null;
  return { toolsets: { diagram: { [DIAGRAM_TOOL]: showDiagram } }, system: DIAGRAM_INSTRUCTIONS };
}
