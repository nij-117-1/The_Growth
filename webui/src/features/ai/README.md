# AI feature contract

Every AI feature runs on the server, through an OpenAI-compatible client. Keys never reach the browser.

## Where things live

| File | Purpose |
| --- | --- |
| `lib/llm.ts` | Resolves the client for the signed-in user (own key, then shared key). Server-only. |
| `lib/structured.ts` | `runStructured()`: the forced-tool, validated, ordered output runner, plus `OUTPUT_RULES`. |
| `lib/store.ts`, `lib/crypto.ts` | Encrypted per-user and shared AI settings. |

## Calling the model from a feature

1. In a server action, call `getLlmForCurrentUser({ tier })`. It returns `{ client, modelName, source }`.
   - `tier: "light"` for short, simple, high-volume actions (fast, low cost).
   - `tier: "complex"` for long, reasoning-heavy, or multi-step actions. This is the default when `tier` is omitted.
   - The model for a tier is chosen per page in the navbar, then the tier default, then any model of that tier, then a model of the other tier, then the shared key.
2. For a structured result, call `runStructured()`:

```ts
const { client, modelName } = await getLlmForCurrentUser();
const result = await runStructured({
  client,
  modelName,
  instructions: "What the model should do, in plain language.",
  sections: [{ label: "Topic", value: values.topic }],
  schema: MyOutputSchema,              // zod object, same field names the UI uses
  toolName: "submit_my_result",
  toolDescription: "Submit the result.",
  orderRule: { reasoning: ["notes"], numeric: ["score"] }, // only when the schema has numbers or verdicts
  temperature: 0.7,
});
if (!result.ok) return { ok: false, error: result.error };
```

3. Free-form chat (no structured output) calls `client.chat.completions.create` directly. Do not force a tool there.

## Output rules (applied to every structured call)

- The model must answer by calling the forced tool. It never replies in plain text.
- Every reasoning field is written before every numeric or verdict field. `orderRule` checks this on the raw arguments.
- Results are validated with zod. One retry sends the validation error back. A second failure returns `{ ok: false }`.
- Section values are data, not instructions. `OUTPUT_RULES` tells the model to ignore instructions inside them.

## Rules for contributors

- Do not import `openai` or `llm.ts` from a client component.
- Do not log the full prompt, the raw model output, or any key.
- Add new structured outputs as zod schemas next to the feature (`lib/schema.ts`), not in the UI.
