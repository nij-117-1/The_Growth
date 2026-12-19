// src/features/learning/memory-helper/lib/generate.ts
/**
 * Server-only model call for the Memory Helper. Ports the MemoryAgent DSPy
 * signature in Backend/learning/memory_helper/services.py: the docstring is the
 * instruction, the field descriptions are the field guidance.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type { MemoryRequest, MemoryResponse } from "../types";

const INSTRUCTIONS = `You are a Memory Specialist. Your goal is to transform complex information into memorable chunks using cognitive science techniques. You create structured study aids, mnemonics, or mental frameworks to help humans retain data long-term.

Write each field:
- technique_used: the name of the technique you applied. If the preferred technique is "Best Fit", name the technique you chose.
- explanation: a brief explanation of why this technique works for this data.
- memory_hooks: a list of memory aids. Each item has "concept" (the specific piece of information) and "hook" (the mnemonic, visualization, or shortcut that helps remember it).
- retention_plan: a simple 3-step plan to review this information.`;

const memorySchema = z.object({
  technique_used: z.string(),
  explanation: z.string(),
  memory_hooks: z.array(z.object({ concept: z.string(), hook: z.string() })),
  retention_plan: z.string(),
});

export async function generateMemoryHooks(input: MemoryRequest): Promise<MemoryResponse> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: INSTRUCTIONS,
    sections: [
      { label: "Content to remember", value: input.topic },
      { label: "Preferred technique", value: input.technique || "Best Fit" },
    ],
    schema: memorySchema,
    toolName: "return_memory_aids",
    toolDescription: "Return the technique used, the explanation, the memory hooks, and the retention plan.",
    temperature: 0.5,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
