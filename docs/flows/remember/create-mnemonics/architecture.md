# Create mnemonics: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/remember/memory-helper/page.tsx`): sets the browser title and renders the page component. Uses the shared Memory layout.
- **Page component** (`webui/src/features/learning/memory-helper/components/pages/MemoryHelperPage.tsx`): the form, the two example buttons, the "Create Mnemonics" button, the empty state, and the result area. Client component.
- **Result components** (`webui/src/features/learning/memory-helper/components/results/`):
  - `MemoryProcessResult.tsx`: the result: explanation, hooks (shown or hidden), retention plan, and the copy and download actions. Also builds the Markdown text.
  - `RetentionPlanList.tsx`: the plan steps, each with a "Mark as done" checkbox.
  - `CalendarExport.tsx`: the start-date picker and the calendar download.
- **Server action** (`webui/src/features/learning/memory-helper/actions/process.ts`): `memoryProcessAction`. Checks sign-in, checks the input, and calls the generator.
- **Generator** (`webui/src/features/learning/memory-helper/lib/generate.ts`): server-only. Builds the instructions, asks the model for one structured answer, and returns the result.
- **Rules** (`webui/src/features/learning/memory-helper/lib/`):
  - `options.ts`: technique names and one-line descriptions.
  - `examples.ts`: the two example inputs.
  - `plan.ts`, `progress.ts`: step progress helpers.
  - `ics.ts`: builds the calendar file. Reads the "when" text of each step, for example a day or week count, and turns it into an all-day event.
  - `action-result.ts`: the shared result shape for actions.
- **Saving** (`webui/src/features/learning/memory-revision/components/SaveSetButton.tsx` and `memory-revision/actions/crud.ts`): `saveMemorySetAction` writes the set. Described in [Spaced Revision](../spaced-revision/architecture.md).
- **Types** (`webui/src/features/learning/memory-helper/types/index.ts`): the form schema, the request and response schemas, the hook and plan step shapes.

## Server and browser split

- The browser holds the form draft (in the browser's local storage, keyed by the active subject) and the result of this run. The draft survives a reload.
- The server checks the topic length and the technique, calls the model, and returns the result. It does not store anything during generation.
- Saving runs on the server: it reads the active subject, writes the set, and returns the set id. The browser stores the id in local storage so the button can link to the set.
- Calendar file creation runs in the browser. Nothing is sent to the server for it.

## Request path

```text
Create Mnemonics (MemoryHelperPage)
  → memoryProcessAction({ topic, technique })   [server action]
  → validateIdentity()
  → MemoryRequestFormSchema check (topic 5 to 2000 characters)
  → generateMemoryHooks(payload)                  [lib/generate.ts]
      → getLlmForCurrentUser({ tier: "light" })   [features/ai]
      → runStructured(...)                         [learning structured runner]
          instructions + sections:
            "Variation seed", "Content to remember", "Preferred technique"
      → one forced tool call returns the structured answer
  → result shown (MemoryProcessResult)

Save for revision (SaveSetButton)
  → saveMemorySetAction({ topic, technique, result, completed_steps })
  → requires an active master subject
  → writes the set (see Spaced Revision)
  → returns the set id → "Test yourself on this set" link
```

## Connections to other apps

- Saved sets are read by [Spaced Revision](../spaced-revision/README.md).
- The retention plan's progress is saved through the set's progress action.
- The Memory Quiz and Question Bank are separate; they do not read these sets.

## AI and external calls

- **What runs on the server**: the model call in `generate.ts`. It uses the signed-in user's own model configuration (`getLlmForCurrentUser`).
- **What user data is sent**: the topic text (the facts you paste), the technique you chose, and a random variation seed. Because this is a learning feature, the active master subject is also added to the model's system context (`learning/lib/structured.ts`, using `master-subject/lib/prompt.ts`). That hidden block can include the subject's name, kind (when not "knowledge"), goal, level, hours per week, equipment or access, and constraints, whichever the profile holds.
- **What comes back**: a technique name used, an explanation, a list of hooks (concept and hook text), and a retention plan (when and task). Steps are cleaned by the schema.
- **On failure**: the page shows the error returned by the action. If the model returns no hooks, the message is "The model returned no memory hooks. Try again, or add more detail to your text." Your text stays in the form.
- **Disclosure**: the page shows, under the technique picker, "Your text is sent to the AI model set up for your account to create these mnemonics." The hidden subject context is not named on the page.
- **eu-compliance-review applies**: this app sends learner-written text to a model and stores the result. Check the transparency notice and the subject context before release.
