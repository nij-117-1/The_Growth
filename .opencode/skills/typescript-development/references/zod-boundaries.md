# Validating boundaries with Zod

Everything that enters from outside the process is `unknown` until parsed. This guide uses Zod; check the installed major version (`npm ls zod`), because some APIs differ between Zod 3 and 4.

## Schema as the single source of truth
```ts
import { z } from "zod";

export const CreateOrderSchema = z.object({
  customerId: z.string().uuid(),
  items: z.array(z.object({ sku: z.string().min(1), qty: z.number().int().positive() })).min(1),
  note: z.string().max(500).optional(),
});

export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;
```
Do not write the interface by hand as well. Two definitions drift.

## parse vs safeParse
- `parse` throws a `ZodError`. Use it at startup (env) where failure should stop the process.
- `safeParse` returns `{ success, data | error }`. Use it for request handling so you can return a 400 with details.
```ts
const result = CreateOrderSchema.safeParse(req.body);
if (!result.success) {
  return res.status(400).json({ error: "invalid_request", issues: result.error.issues });
}
const input = result.data; // fully typed
```
Do not echo raw input back in error responses without thinking about what it may contain.

## Common boundaries
- **HTTP:** body, query, params, headers.
- **Environment:** `process.env`, see `node-service-structure.md`.
- **JSON from disk or the network:** `JSON.parse` returns `any`; wrap it:
  ```ts
  function parseJson(text: string): unknown { return JSON.parse(text); }
  const data = Schema.parse(parseJson(text));
  ```
- **Database rows** from raw SQL, queues, and webhooks.
- **LLM output:** treat as untrusted input. Validate against a schema and retry or fail on mismatch. See `llm-form-structured-output` and `mastra-agents`.

## Transform at the edge, keep the domain clean
```ts
const QuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  since: z.coerce.date().optional(),
});
```
Coerce strings from query strings and env vars at the boundary, so inner code gets real numbers and dates.

## Discriminated unions
```ts
const EventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("created"), id: z.string() }),
  z.object({ type: z.literal("deleted"), id: z.string(), reason: z.string() }),
]);
type Event = z.infer<typeof EventSchema>;

function handle(e: Event): void {
  switch (e.type) {
    case "created": return;
    case "deleted": return;
    default: { const _never: never = e; throw new Error(`unhandled ${String(_never)}`); }
  }
}
```

## Branded and refined types
```ts
const Email = z.string().email().brand<"Email">();
type Email = z.infer<typeof Email>;
```
Use brands where mixing up two string IDs would be a real bug.

## Pitfalls
- Using `.passthrough()` or accepting unknown keys on writes. Strip unknown keys by default.
- Validating only the happy path of nested data. Put `.min`, `.max`, and length limits on strings and arrays that come from users.
- Parsing the same data repeatedly in inner layers. Parse once at the edge.
- Writing `as CreateOrderInput` instead of parsing.
- Setting limits so loose that the schema documents nothing.

## Testing schemas
Test accepted and rejected inputs with `it.each`, including boundaries (empty array, max length, wrong type, extra keys).
