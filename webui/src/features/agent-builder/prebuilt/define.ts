// src/features/agent-builder/prebuilt/define.ts
/**
 * The two kinds of app tool. A read tool runs freely. A write tool pauses the
 * chat until the user approves it. Errors go back to the model as `{ error }`.
 * Nothing here deletes: prebuilt agents only read, add, and update.
 */
import { createTool, type Tool } from "@mastra/core/tools";
import type { z } from "zod";

export interface ToolDefinition<S extends z.ZodObject> {
  /** Same as the key it is registered under, for example `tasks_add`. */
  id: string;
  description: string;
  input: S;
  run: (input: z.infer<S>) => Promise<unknown>;
}

/** What a write tool returns. `message` says what changed; `link` is the app page that shows it. */
export interface WriteResult {
  message: string;
  link?: string;
}

function build<S extends z.ZodObject>({ id, description, input, run }: ToolDefinition<S>, requireApproval: boolean): Tool {
  return createTool({
    id,
    description,
    inputSchema: input,
    requireApproval,
    execute: async (args: unknown) => {
      try {
        return await run(input.parse(args));
      } catch (error) {
        console.error(`Tool ${id} failed`, error);
        return { error: error instanceof Error ? error.message : "The tool failed." };
      }
    },
  }) as unknown as Tool;
}

export function readTool<S extends z.ZodObject>(definition: ToolDefinition<S>): Tool {
  return build(definition, false);
}

export function writeTool<S extends z.ZodObject>(
  definition: Omit<ToolDefinition<S>, "run"> & { run: (input: z.infer<S>) => Promise<WriteResult> },
): Tool {
  return build(definition as ToolDefinition<S>, true);
}
