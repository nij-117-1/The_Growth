/**
 * The canvas tools. They are added to a single run, only while the chat's canvas is
 * on, so a switched-off canvas is invisible to the model. The username and the
 * conversation are bound here, never taken from the model. No approval prompt:
 * every change is a version the user can restore.
 */
import "server-only";
import type { Tool } from "@mastra/core/tools";
import { z } from "zod";
import { readTool } from "../prebuilt/define";
import type { AgentConfig } from "./agent-store";
import { changeCanvas, readCanvas } from "./canvas-store";
import { CANVAS_MAX_CHARS, canvasMessage, canvasOn, readSection, sectionsOf } from "./canvas-text";
import { applyEdits, searchSections } from "./memory-text";

function canvasTools(username: string, threadId: string, actor: string): Record<string, Tool> {
  return {
    canvas_read: readTool({
      id: "canvas_read",
      description: "Read the canvas, or one of its sections by heading.",
      input: z.object({ heading: z.string().max(300).optional().describe("Omit to read the whole document") }),
      run: async ({ heading }) => {
        const { version, content } = await readCanvas(username, threadId);
        if (!heading) return { version, content };
        const section = readSection(content, heading);
        return section === null ? { error: "No section has that heading." } : { version, content: section };
      },
    }),
    canvas_search: readTool({
      id: "canvas_search",
      description: "Find the canvas sections that best match some words.",
      input: z.object({ query: z.string().trim().min(2).max(200) }),
      run: async ({ query }) => {
        const { version, content } = await readCanvas(username, threadId);
        const files = sectionsOf(content).map((section) => ({ path: section.heading || "(start)", content: section.text }));
        return { version, matches: searchSections(files, query) };
      },
    }),
    canvas_edit: readTool({
      id: "canvas_edit",
      description: "Change part of the canvas by replacing exact text. All edits apply, or none. Each old text must appear exactly once.",
      input: z.object({
        edits: z
          .array(z.object({ old: z.string().min(1).max(8000).describe("Exact text now in the canvas"), new: z.string().max(8000).describe("Replacement; empty removes it") }))
          .min(1)
          .max(20),
      }),
      run: async ({ edits }) => {
        const { version } = await changeCanvas(username, threadId, actor, (current) => applyEdits(current, edits));
        return { message: `Updated the canvas (version ${version}).`, version };
      },
    }),
    canvas_write: readTool({
      id: "canvas_write",
      description: "Replace the whole canvas with new Markdown. For a first draft or a full rewrite.",
      input: z.object({
        content: z.string().max(CANVAS_MAX_CHARS),
        baseVersion: z.number().int().min(0).describe("The canvas version you are replacing"),
      }),
      run: async ({ content, baseVersion }) => {
        const { version } = await changeCanvas(username, threadId, actor, () => content, baseVersion);
        return { message: `Wrote the canvas (version ${version}).`, version };
      },
    }),
  };
}

/** Stream options that give one run the canvas. Empty when it is off for this chat. */
export async function canvasRunOptions(
  config: AgentConfig,
  username: string,
  thread: { id: string; metadata?: Record<string, unknown> | null },
) {
  if (!canvasOn(thread.metadata, config.canvasEnabled)) return {};
  return {
    toolsets: { canvas: canvasTools(username, thread.id, config.name) },
    system: canvasMessage(await readCanvas(username, thread.id)),
  };
}
