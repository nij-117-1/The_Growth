# Mastra memory

Use this when an agent must remember a conversation or a user across calls.

## Memory

Memory stores conversation history. Pass a `resource` (the user) and a `thread` (the conversation) on each call.

```typescript
import { Agent } from '@mastra/core/agent'
import { Memory } from '@mastra/memory'

export const memoryAgent = new Agent({
  id: 'memory-agent',
  name: 'Memory Agent',
  instructions: 'You remember what the user tells you.',
  model: 'openai/gpt-6.1-sol',
  memory: new Memory({ options: { lastMessages: 20 } }),
})

await memoryAgent.generate('My favorite color is blue.', {
  memory: { resource: 'user-123', thread: 'conversation-123' },
})

const reply = await memoryAgent.generate("What's my favorite color?", {
  memory: { resource: 'user-123', thread: 'conversation-123' },
})
```

Rules:
- Memory needs a storage provider. Add one on the Mastra instance, for example `new LibSQLStore({ id: 'mastra-storage', url: ':memory:' })` from `@mastra/libsql`. Give it an `id`.
- A thread's owner (`resource`) cannot change after creation. Do not reuse a thread ID across owners.
- Observational Memory (`new Memory({ options: { observationalMemory: true } })`) compresses long history. It needs a `threadId` when the scope is thread. With it enabled, `lastMessages` does nothing.
- Call `await memory.settled()` before shutdown when async buffering is on, or pending work is lost.
