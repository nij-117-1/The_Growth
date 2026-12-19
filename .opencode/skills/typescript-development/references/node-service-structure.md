# Node service structure

## Feature-based layout
Keep everything for a feature together so it can be read, changed, and tested as a unit.
```
src/
  index.ts                     # starts the process
  app.ts                       # builds the app (routes, middleware); no listen() here so tests can import it
  config/
    env.ts                     # parses process.env once with Zod
  lib/
    logger.ts                  # pino instance
    errors.ts                  # AppError and subclasses
    result.ts                  # optional Result helpers
  features/
    orders/
      order.schema.ts          # Zod schemas and inferred types
      order.service.ts         # business logic, no HTTP types
      order.repository.ts      # database access behind an interface
      order.routes.ts          # thin HTTP layer: parse, call service, map errors
      order.service.test.ts
```
Rules of thumb:
- The service layer knows nothing about HTTP. The routes layer knows nothing about SQL.
- Features import from `lib/` and from other features' public exports only (an `index.ts`), never from their internals.
- If a file mixes responsibilities or passes roughly 250 lines, split it (see `code-split-and-standardise`).

## Typed environment config
```ts
// src/config/env.ts
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type Env = z.infer<typeof EnvSchema>;

export const env: Env = EnvSchema.parse(process.env);
```
Fail at startup with a clear message rather than at first use. Never log the whole `env` object. Ship an `.env.example` with names and no real values.

## Thin entry point and graceful shutdown
```ts
// src/index.ts
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { buildApp } from "./app.js";

const app = buildApp();
const server = app.listen(env.PORT, () => logger.info({ port: env.PORT }, "listening"));

function shutdown(signal: string): void {
  logger.info({ signal }, "shutting down");
  server.close((err) => process.exit(err ? 1 : 0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "unhandled rejection");
  process.exit(1);
});
```

## Dependency injection without a framework
Pass dependencies as parameters so tests can supply fakes:
```ts
export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
}

export function createOrderService(deps: { repo: OrderRepository; clock: () => Date }) {
  return {
    async getOrder(id: string): Promise<Order> {
      const order = await deps.repo.findById(id);
      if (!order) throw new NotFoundError("order", id);
      return order;
    },
  };
}
```

## Logging
- Use a structured logger (`pino`) in services. Log objects, not concatenated strings: `logger.info({ orderId }, "order created")`.
- CLIs may write their intended output to stdout and diagnostics to stderr.
- Do not log secrets, tokens, or personal data (see `eu-compliance-review`). Configure redaction paths.
- Attach a request or correlation ID to every log line in a request.

## Typical `package.json` scripts
```json
{
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc -p tsconfig.build.json",
    "start": "node dist/index.js",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "test": "vitest run",
    "test:coverage": "vitest run --coverage"
  }
}
```

## ESLint flat config
```js
// eslint.config.js
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "coverage"] },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
);
```
`no-floating-promises` is the single most valuable rule here. Check the typescript-eslint docs for the installed version, since the config helpers evolve.
