"use server";

/**
 * "Generate with AI" for custom card schemas. Admins only, like saving a shared agent.
 * Returns definition texts only; the form decides whether to keep them.
 */
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { ADMIN_ONLY_ERROR, agentAdmin } from "../lib/admin";
import { MAX_CARD_TOOLS, parseCardDefinition } from "../lib/custom-cards";

const INSTRUCTIONS = `You design display cards for an AI assistant. Each card is a tool whose arguments are the content shown on the card.
From the request, or from the example data in it, write one definition per distinct kind of card, and no more than asked for.
- name: lower case letters, digits and underscores, starting with a letter, up to 40. Different from the existing names.
- description: one or two sentences saying when the assistant should show this card.
- parameters: a JSON Schema with "type": "object" and "properties". Give every property a "type" and a short "description", every array an "items", and list the essential ones in "required". Do not use $ref.
Include a "title" string property. Use an array of objects with a few plain fields for rows of records, so it shows as a table.`;

const schema = z.object({
  cards: z
    .array(
      z
        .object({ name: z.string(), description: z.string(), parameters: z.record(z.string(), z.unknown()) })
        .superRefine((card, context) => {
          const checked = parseCardDefinition(JSON.stringify(card));
          if (typeof checked === "string") context.addIssue({ code: "custom", message: checked });
        }),
    )
    .min(1)
    .max(MAX_CARD_TOOLS),
});

export type WriteCardsResult = { ok: true; definitions: string[] } | { ok: false; error: string };

export async function writeCardsAction(input: { request: string; existing: string[] }): Promise<WriteCardsResult> {
  if (!(await agentAdmin())) return { ok: false, error: ADMIN_ONLY_ERROR };
  const request = String(input.request ?? "").trim().slice(0, 4000);
  if (!request) return { ok: false, error: "Describe the card first." };

  try {
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: INSTRUCTIONS,
      sections: [
        { label: "Request", value: request },
        { label: "Existing card names", value: (Array.isArray(input.existing) ? input.existing : []).slice(0, MAX_CARD_TOOLS).join(", ") },
      ],
      schema,
      toolName: "write_card_schemas",
      toolDescription: "Save the card definitions.",
      temperature: 0.3,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, definitions: result.data.cards.map((card) => JSON.stringify(card, null, 2)) };
  } catch (error) {
    console.error("Could not write card schemas", error);
    return { ok: false, error: error instanceof Error && error.message.length < 200 ? error.message : "The cards could not be written. Try again." };
  }
}
