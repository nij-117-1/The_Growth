# Running a signature (generator)

Use this when calling a signature: `ax(sig)`, `forward()`, reasoning, per-call options, validation errors, and checking the prompt.

## 8. Running a Signature (Generator)

In DSPy you wrap a signature in `dspy.Predict(Sig)` and call it. In Ax, `ax(sig)` creates the generator, and `forward()` calls it. The generator is the `Predict` equivalent.

```typescript
import { ai, ax } from '@ax-llm/ax';

const llm = ai({ name: 'openai', apiKey: process.env.OPENAI_APIKEY! });
const predictor = ax(requirementsClarifier);   // dspy.Predict(RequirementsClarifier)

const result = await predictor.forward(llm, {  // predictor(problemStatement=..., userQuestions=...)
  problemStatement: 'Design a URL shortener for 100M DAU.',
  userQuestions: ['What is the read/write ratio?', 'Do links expire?'],
});
console.log(result.clarificationScore, result.redFlags);
```

Rules:
- The first argument to `forward()` is the `ai(...)` client, not an API key.
- Input keys must match the signature's input field names. Output keys come back typed.
- Create the generator once and reuse it. Build a new one only when the signature changes.
- Use `streamingForward()` when you want partial output. Do not pass a stream option to `forward()`.

### Chain of thought (ChainOfThought equivalent)

In DSPy, `dspy.ChainOfThought(Sig)` adds a `reasoning` field before the outputs. In Ax, add an internal output with `!`. Ax generates it but strips it from the result:

```typescript
const reasoned = ax(
  'problemText:string -> reasoning!:string, solutionText:string',
);
```

Fluent form: `.output('reasoning', f.string('Step-by-step reasoning').internal())`.

To read the reasoning, set `showThoughts: true` on the call and read `result.thought`. Use this for models with native reasoning instead of an extra field.

### Per-call options

```typescript
const result = await predictor.forward(llm, input, {
  maxRetries: 3,
  modelConfig: { temperature: 0.2 },
  abortSignal: AbortSignal.timeout(15_000),
});
```

Set defaults once on the generator with `ax(sig, { description, maxRetries, modelConfig })`. A value passed on the call overrides the default.

### Validation errors

If the output fails a constraint (for example `min`/`max`, `class`, or a `pattern`), Ax retries with the error as feedback, up to `maxRetries`. If retries run out, it throws `AxGenerateError`:

```typescript
import { AxGenerateError } from '@ax-llm/ax';

try {
  await predictor.forward(llm, input);
} catch (err) {
  if (err instanceof AxGenerateError) console.log(err.details.model, err.details.signature);
}
```

### Checking the prompt

To confirm the instruction and field descriptions the model actually received, read the chat log after a call:

```typescript
for (const entry of predictor.getChatLog()) {
  for (const msg of entry.messages) {
    if (msg.role === 'system') console.log(msg.content);
  }
}
```

If the instruction does not show up in the system message, the signature was not built as intended.
