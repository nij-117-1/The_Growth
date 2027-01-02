/**
 * Diagrams: an ability like the canvas. An agent draws with one tool, the user sees the drawings
 * in their own panel, and each chat can switch it off. Running the tool changes nothing. Pure.
 */
import { z } from "zod";

export const DIAGRAM_TOOL = "show_diagram";
/** Thread metadata key of the chat's own switch. */
export const DIAGRAM_KEY = "diagram";

export const diagramSchema = z.object({
  title: z.string().max(200),
  code: z
    .string()
    .min(1)
    .max(8000)
    .describe('Mermaid code only, no code fence. The first line names the type, such as "flowchart TD", "sequenceDiagram", "mindmap" or "timeline". Put node labels in double quotes.'),
  note: z.string().max(600).optional().describe("One or two sentences on how to read it"),
});

export type Diagram = z.infer<typeof diagramSchema>;

export const DIAGRAM_DESCRIPTION = "Draw a diagram of how things connect: a process with branches, a sequence, a hierarchy, a mind map or a timeline.";

export const DIAGRAM_INSTRUCTIONS = `## Diagrams
When how things connect is easier to see than to read, call show_diagram. The user sees it beside the chat, so do not repeat the code or its content in your reply.`;

export function diagramOn(metadata: Record<string, unknown> | null | undefined, agentDefault: boolean | undefined): boolean {
  const choice = metadata?.[DIAGRAM_KEY];
  return typeof choice === "boolean" ? choice : Boolean(agentDefault);
}

/** The diagram of a tool call, or null when it is another tool or its input does not fit. */
export function readDiagram(toolName: string, input: unknown): Diagram | null {
  if (toolName !== DIAGRAM_TOOL) return null;
  const parsed = diagramSchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

export const diagramToMarkdown = ({ title, code, note }: Diagram) =>
  [`**${title}**`, "", "```mermaid", code.trim(), "```", ...(note ? ["", note] : [])].join("\n");
