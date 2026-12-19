# Mastra workflows

Use this when the steps and their order are known in advance (agents decide steps at run time; workflows do not).

## Workflows

Use a workflow when the steps and their order are known in advance. Use an agent when the model should decide the steps.

```typescript
import { createStep, createWorkflow } from '@mastra/core/workflows'
import { z } from 'zod'

const formatStep = createStep({
  id: 'format-step',
  inputSchema: z.object({ message: z.string() }),
  outputSchema: z.object({ formatted: z.string() }),
  execute: async ({ inputData }) => ({ formatted: inputData.message.toUpperCase() }),
})

export const testWorkflow = createWorkflow({
  id: 'test-workflow',
  inputSchema: z.object({ message: z.string() }),
  outputSchema: z.object({ formatted: z.string() }),
})
  .then(formatStep)
  .commit()
```

Register it on the Mastra instance (`workflows: { testWorkflow }`), then run it:

```typescript
const workflow = mastra.getWorkflow('testWorkflow')
const run = await workflow.createRun()

const result = await run.start({ inputData: { message: 'hello' } })
if (result.status === 'success') console.log(result.result)
```

Rules:
- Check `result.status` before reading output. Statuses are `success`, `failed`, `suspended`, `tripwire`, and `paused`.
- Pass shared values through workflow `stateSchema` and `setState`, not through every step's schema.
- Use `.branch()` and `.parallel()` for control flow, per https://mastra.ai/docs/workflows/control-flow.md.
- Call an agent from a step with `mastra?.getAgent('name')`. Pipe `stream.textStream` into `writer` to stream output.
- Use `.getWorkflow('key')` with the registration key, not the `id`, for full types.
