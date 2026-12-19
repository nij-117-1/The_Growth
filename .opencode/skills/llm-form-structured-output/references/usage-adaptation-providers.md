# Usage, adapting to a new task, and provider notes

Use this after the core files in `SKILL.md` exist: running the example, changing the form and schema for a new task, and provider differences.

Contents: Sample run, Adapting to a new task, Provider notes

## Sample run (`run.ts`)

```ts
import { EvaluationInput } from "./schema";
import { evaluate } from "./llm";

const input = EvaluationInput.parse({
  subject: "Vendor proposal from Acme Cloud for log storage",
  context: "We need cheaper log retention for 12 months with EU data residency.",
  criteria: "Price per GB\nEU hosting\nExport API\nSLA of 99.9% or higher",
  evidence: "0.02 EUR per GB-month. Frankfurt hosting. REST export API. SLA is 99.5%.",
});
console.log(JSON.stringify(await evaluate(input), null, 2));
```

Run with `npx tsx run.ts`. The output has `pros` and `cons` before `score`, and `score` before `justification`.

## Adapting to a new task

1. Change `FIELDS` and `EvaluationInput` together. The form and prompt update automatically.
2. Pick reasoning fields that fit the task, such as `findings`, `risks`, or `steps`. Put them before any number, label, or decision in `EvaluationResult`.
3. Update `ORDER_RULE` so `reasoning` lists those fields and `numeric` lists every number, label, or decision field.
4. Update the system prompt and field descriptions to match.
5. Render the form from `FIELDS` so the UI order matches the prompt order.

## Provider notes

- **OpenAI and compatible servers**: a named `tool_choice` forces the call. Some compatible servers ignore it, so the code checks for a tool call every time.
- **Anthropic native API**: use `input_schema` instead of `parameters`, `tool_choice: { type: "tool", name }`, and read the `tool_use` block. The order check works the same way on the serialised input.
- **Strict mode** (`strict: true`): requires all properties to be required with `additionalProperties: false`. It can help keep field order. Test it on your model before enabling it, and keep the order check either way.
