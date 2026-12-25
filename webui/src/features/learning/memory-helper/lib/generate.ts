// src/features/learning/memory-helper/lib/generate.ts
/**
 * Server-only model call for the Memory Helper. Ports the MemoryAgent DSPy
 * signature in Backend/learning/memory_helper/services.py: the docstring is the
 * instruction, the field descriptions are the field guidance.
 */
import { newSeed } from "@/lib/seed";
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import type { MemoryRequest, MemoryResponse } from "../types";

const INSTRUCTIONS = `You are a Memory Specialist. Your goal is to transform complex information into memorable chunks using cognitive science techniques. You create structured study aids, mnemonics, or mental frameworks to help humans retain data long-term.

Rules:
- Work only from the content given. Do not add facts it does not state. If a fact in it looks wrong, say so in the explanation.
- Cover every item in the content, one memory hook per item, and keep the original order when the order matters.
- Make each hook short, concrete and easy to picture. It must lead back to the exact fact, not just the topic.

Write each field:
- technique_used: the name of the technique you applied. If the preferred technique is "Best Fit", name the technique you chose.
- explanation: a brief explanation of why this technique works for this data.
- memory_hooks: a list of memory aids. Each item has "concept" (the specific piece of information) and "hook" (the mnemonic, visualization, or shortcut that helps remember it).
- retention_plan: a list of exactly 3 review steps. Each step has "when" (the review time, such as "Day 1", "Day 3", or "Day 7") and "task" (what to do at that review, in one or two sentences).`;

const memorySchema = z.object({
  technique_used: z.string(),
  explanation: z.string(),
  memory_hooks: z.array(z.object({ concept: z.string(), hook: z.string() })),
  retention_plan: z.array(z.object({ when: z.string(), task: z.string() })),
});

export async function generateMemoryHooks(input: MemoryRequest): Promise<MemoryResponse> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    instructions: INSTRUCTIONS,
    sections: [
      { label: "Variation seed (use it to vary ideas, examples and wording on every run)", value: newSeed("memory") },
      { label: "Content to remember", value: input.topic },
      { label: "Preferred technique", value: input.technique || "Best Fit" },
    ],
    schema: memorySchema,
    toolName: "return_memory_aids",
    toolDescription: "Return the technique used, the explanation, the memory hooks, and the retention plan as a list of steps.",
    temperature: 0.7,
  });
  if (!result.ok) throw new Error(result.error);
  if (result.data.memory_hooks.length === 0) {
    throw new Error("The model returned no memory hooks. Try again, or add more detail to your text.");
  }
  return result.data;
}
