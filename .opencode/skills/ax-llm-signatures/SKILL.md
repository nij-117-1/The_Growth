---
disable-model-invocation: true
name: ax-llm-signatures
description: Write and review Ax (@ax-llm/ax) signatures in TypeScript, the DSPy-style equivalent of dspy.Signature. Use when defining the instruction (the class docstring equivalent), input and output field descriptions, types, constraints, or class/boolean value guidance with ax(), s(), or f(). Also covers running a signature as a generator (the dspy.Predict / ChainOfThought equivalent) and multimodal inputs (image, audio, file).
license: MIT
compatibility: opencode
metadata:
  audience: maintainers
  workflow: signatures
  package: "@ax-llm/ax"
  upstream: "https://github.com/ax-llm/ax"
---

# Ax Signatures (@ax-llm/ax)

A signature declares a task: its instruction, its typed inputs, and its typed outputs. Ax renders all three into the prompt. This skill covers signatures only.

## Before you start
- Read `package.json` for the installed `@ax-llm/ax` version and look at how existing signatures in the project are written (string, fluent, or Zod form). Match that style.
- The upstream docs below track the `main` branch, which can be newer than the installed version. If a call or helper does not exist, check the installed package's types and README before changing the signature.
- Keep provider keys in environment variables. Never log full prompts that contain personal data.

## Reference

- Signature reference (most complete): https://raw.githubusercontent.com/ax-llm/ax/main/src/ax/skills/ax-signature.md
- Repo: https://github.com/ax-llm/ax
- Examples: https://github.com/ax-llm/ax/tree/main/src/examples (see `standard-schema.ts`, `fluent-signature-example.ts`, `structured_output.ts`)

## DSPy to Ax Mapping

In DSPy, the class docstring is the instruction and each field's `description=` is the field guidance. Ax has no class. The same information lives on the signature itself.

| DSPy | Ax string form | Ax fluent form |
|---|---|---|
| Class docstring (instruction) | Leading quoted text: `"Instruction" in:string -> out:string` | `f().description('Instruction')` |
| `dspy.InputField(description=...)` | Quoted text after the type: `name:string "description"` | `f.string('description')` |
| `dspy.OutputField(description=...)` | Quoted text after the type: `name:string "description"` | `f.string('description')` |
| `Literal["a", "b"]` | `name:class "a, b"` (output fields) | `f.class(['a', 'b'], 'description')` |
| `Optional[X] = None` | `name?:type` | `.optional()` |
| `List[X]` | `name:type[]` | `.array()` |
| `Dict` / nested dict | `name:object{ key:type, ... }` | `f.object({ key: f.string('...') }, 'description')` |

Ax accepts the instruction and field descriptions in three equivalent styles. Use the smallest one that fits.

Note: an instruction can also be passed as an option to the generator, `ax(sig, { description: '...' })`. Prefer keeping it in the signature so it travels with the contract.

## 1. Instruction (Class Docstring Equivalent)

String form, quoted at the very start, before the first field:

```typescript
import { ax } from '@ax-llm/ax';

const clarifier = ax(
  '"You are a senior interviewer evaluating requirements clarification. Judge whether the candidate asked about scale, edge cases, and priorities." problemStatement:string, userQuestions:string[] -> clarificationScore:number(min 0, max 100), overallFeedback:string',
);
```

Fluent form:

```typescript
import { f } from '@ax-llm/ax';

const clarifier = f()
  .description('You are a senior interviewer evaluating requirements clarification. Judge whether the candidate asked about scale, edge cases, and priorities.')
  .input('problemStatement', f.string('The system design problem given to the candidate'))
  .input('userQuestions', f.string('Clarifying questions the candidate asked').array())
  .output('clarificationScore', f.number('Score from 0 to 100 for clarification quality').min(0).max(100))
  .output('overallFeedback', f.string('Constructive feedback on the clarification phase'))
  .build();
```

Rules for the instruction:
- Write it as a role plus a task: who the model is, what to do, what to judge.
- Put the output contract in the instruction only when it is not already clear from the fields.
- Keep the quoted string on one line. Use the fluent `.description()` with a template literal for longer text.
- Do not repeat field-level details here. Put those on the fields.

## 2. Field Descriptions

Each field gets one short, specific description. The description is what tells the model what to put in that field.

String form, description in quotes after the type and any modifiers:

```typescript
const sig = ax(
  '"Score sales leads" leadNotes:string "Free-text notes from the call" -> fitScore:number(min 0, max 100) "0 to 100 fit for our ICP", nextStep:class "call, email, drop" "Recommended next action"',
);
```

Fluent form, description as the first argument of each type helper:

```typescript
const sig = f()
  .input('leadNotes', f.string('Free-text notes from the call'))
  .output('fitScore', f.number('0 to 100 fit for our ICP').min(0).max(100))
  .output('nextStep', f.class(['call', 'email', 'drop'], 'Recommended next action'))
  .build();
```

Zod form, description with `.describe()`:

```typescript
import { z } from 'zod';

const sig = f()
  .input('leadNotes', z.string().describe('Free-text notes from the call'))
  .output('fitScore', z.number().min(0).max(100).describe('0 to 100 fit for our ICP'))
  .build();
```

Rules for field descriptions:
- Say what the value is and how to fill it, with an example when the format is not obvious (`e.g., '100M DAU'`).
- For a number, state the range. For a list, state what each item is.
- For a date, state the format.
- Do not put the instruction in a field description. Put it in the signature instruction.

## 3. Types

| Type | String syntax | Fluent | TypeScript result |
|---|---|---|---|
| String | `name:string` | `f.string(desc)` | `string` |
| Number | `name:number` | `f.number(desc)` | `number` |
| Boolean | `name:boolean` | `f.boolean(desc)` | `boolean` |
| Class (enum) | `name:class "a, b, c"` | `f.class(['a','b','c'], desc)` | `'a' \| 'b' \| 'c'` |
| Date | `name:date` | `f.date(desc)` | `Date` |
| Datetime | `name:datetime` | `f.datetime(desc)` | `Date` |
| URL | `name:url` | `f.url(desc)` | `string` |
| Code | `name:code(python)` | `f.code(desc)` | `string` |
| JSON | `name:json` | `f.json(desc)` | `any` |
| Object | `name:object{ a:string, b?:number }` | `f.object({ ... }, desc)` | typed object |
| Image (input) | `name:image` | `f.image(desc)` | image object |
| Audio | `name:audio` | `f.audio(desc)` | audio input or output |
| File (input) | `name:file` | `f.file(desc)` | file object |

Rules for types:
- Use `class` for a fixed set of labels. Its values are output-only.
- Use `object{...}` for structured output. Use `[]` after it for a list of objects.
- Media (`image`, `file`) is input only and top-level only.
- `z.enum()` maps to `class`, so use it on output fields only.

## 4. Constraints and Modifiers

String form, modifiers in parentheses after the type. The string form is strict: a modifier that does not apply to the type is a parse error.

| Modifier | Applies to | Example |
|---|---|---|
| `min N` / `max N` | string length, number value | `score:number(min 0, max 100)` |
| `format email\|uri\|date\|date-time` | string | `contact:string(format email)` |
| `pattern "regex" "desc"` | string | `invoiceNo:string(pattern "^INV-\\d+$" "INV- then digits")` |
| `item "desc"` | arrays | `tags:string(item "a short tag")[]` |
| `cache` | top-level input | `corpus:string(cache)` |
| `true "desc"` / `false "desc"` | boolean | `urgent:boolean(true "...", false "...")` |

Optional fields and internal fields:

- `note?:string`: optional. Goes on the name, never after the type.
- `reasoning!:string`: internal. Ax generates it but strips it from the result. Use it for chain-of-thought.

Fluent equivalents: `.min()`, `.max()`, `.email()`, `.url()`, `.regex(pattern, message)`, `.optional()`, `.array()`, `.cache()`, `.internal()`.

Zod equivalents: `.min()`, `.max()`, `.email()`, `.url()`, `.regex()`, `.refine()`. These run in the retry pipeline, so a failed check sends feedback to the model and retries.

## 5. Describing Boolean and Class Values

When each label needs its own guidance, describe the labels instead of only listing them:

```typescript
const triage = ax(`
  "Triage a support ticket." ticketText:string ->
  urgent:boolean(
    true "Customers cannot complete a core task",
    false "A routine request or minor inconvenience"
  ) "Does this need immediate attention?",
  team:class "support, billing, engineering"(
    support "Product usage questions",
    billing "Invoice or charge disputes",
    engineering "Broken functionality"
  ) "Which team should investigate?"
`);
```

Fluent equivalent:

```typescript
const team = f.class(['support', 'billing', 'engineering'], 'Which team should investigate?')
  .describeValues({
    support: 'Product usage questions',
    billing: 'Invoice or charge disputes',
    engineering: 'Broken functionality',
  });
```

Descriptions are guidance, not extra validation. Partial descriptions are allowed. Unknown labels and duplicate keys are errors.

## 6. Naming

- Field names are part of the prompt. Use specific names: `customerEmail`, `clarificationScore`, `missedQuestions`.
- Avoid `text`, `data`, `input`, `output`, `result`, `val`, `x`.
- Names cannot start with a number.
- Keep input and output names distinct within one signature.

## 7. Running, Converting, and Multimodal

These are in `references/` so this file stays short:

- `references/running-generators.md`: `ax(sig)`, `forward(llm, values)`, `streamingForward`, chain of thought with `!` fields, per-call options, `AxGenerateError`, and `getChatLog()` to confirm the prompt the model received.
- `references/dspy-conversion.md`: converting a `dspy.Signature` class (docstring, field descriptions, `Literal`, `Optional`, `List`) and the long multi-line description pattern.
- `references/multimodal.md`: `image`, `audio`, and `file` fields, how to pass base64 data, and the top-level-only rules.

## 8. Common Mistakes

- Trying to find a docstring. Put the instruction on the signature with `.description()` or the leading quoted string.
- Putting the task instruction in every field description. Keep it on the signature, and keep fields short.
- A vague field name with a long description. Rename the field so it says what it holds.
- Using `z.enum()` or `class` on an input. Both are output-only.
- Using `f.array(f.string())` or `f.optional(...)`. These are removed. Use `f.string().array()` and `.optional()`.
- Putting `?` after the type (`name:string?`). The optional marker goes on the name (`name?:string`).
- Writing a number range only in prose. Use `min` and `max` so validation enforces it.
- Using `default=None` logic in the signature. Mark the field optional and handle the missing value in code.

## Checklist

- [ ] The signature has an instruction that states the role and the task.
- [ ] Every input and output has a short, specific description.
- [ ] Field names are specific and do not start with a number.
- [ ] Fixed label sets use `class`, with value descriptions when labels need guidance.
- [ ] Numbers have `min`/`max`, and strings have `format` or `pattern` where applicable.
- [ ] Optional fields use `?` on the name, and internal reasoning uses `!`.
- [ ] After one real call, the system message in `getChatLog()` shows the expected instruction and field descriptions.
- [ ] The generator is created once with `ax(sig)` and called with `forward(llm, values)`.
- [ ] Multimodal fields are top-level, media is passed as base64 with the correct `mimeType`, and the chosen model supports that media type.

## Related skills
- `dspy-modules` for the Python (DSPy) original of a signature you are converting
- `llm-form-structured-output` for forced tool-call output where reasoning must come before scores
- `mastra-agents` for agents, tools, memory, and workflows around the model call
- `security-code-review` for prompt-injection and data-leak review; `test-automation` for tests with a stubbed model
