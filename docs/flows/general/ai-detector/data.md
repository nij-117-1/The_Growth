# AI Detector: data

## Stored records

### 1. Saved draft (this browser only)

- **Name:** the AI Detector draft, key `tools.ai-detector.wizard.v1`.
- **Storage:** the browser's local storage on this device, through the shared `usePersistedState` hook (which may add a prefix for the active subject). Not sent to the server and not in the app data folder.
- **Owner key:** none on the server. Whoever uses that browser sees the draft.
- **Write frequency:** debounced, on each change to the text, the context, the tone, the instructions, and each result.
- **Clearing:** **Start over** (the status control, tapped twice to reset, or the clear control with its own confirm) resets the draft to its starting values.

Fields of the draft (`WizardDraft` in `types/index.ts`):

- **step**: text. One of `detect`, `humanize` or `recheck`. Kept for older drafts; not read any more. Set by the app (always `detect`).
- **originalText**: text. The text that was last checked. Required; starts empty. Set by the app on a successful check.
- **detect**: the estimate (section 2), or nothing. Set by the app from the check.
- **humanize**: the rewrite (section 3), or nothing. Set by the app from the rewrite.
- **recheck**: the estimate of the rewrite (section 2), or nothing. Set by the app from the re-check.
- **text**: text, optional. What is in the text box now. Missing in older drafts (then `originalText` is used).
- **context**: text, optional. The context typed under **Add context (optional)**. Up to 2,000 characters.
- **tone**: text, optional. One of `conversational`, `casual`, `professional`, `academic`, `witty`. Default `conversational`. Set by the person.
- **instructions**: text, optional. The rewrite instructions. Up to 2,000 characters (the rewrite request takes the first 2,000). Set by the person.

### 2. Estimate (from the check, and from the re-check)

- **ai_score**: number, 0 to 1. Shown as a percentage. Set by the model.
- **verdict**: one of `Likely AI`, `Likely Human`, `Mixed`. Shown as **Reads like AI**, **Reads like a person**, **Unclear or mixed**. Set by the model.
- **reason**: text. The model's explanation. Set by the model.
- **flagged_patterns**: a list of text items (phrases or patterns). Defaults to an empty list. Set by the model.
- **suggested_changes**: a list of text items. Defaults to an empty list. Set by the model.

### 3. Rewrite

- **humanized_text**: text. The rewritten text. Set by the model.
- **changes_made**: a list of text items. Set by the model; defaults to an empty list.
- **confidence**: number, 0 to 1. The model's own confidence that the rewrite passes as human-written. Set by the model. Not a measured value.

### 4. Form limits (checked before sending)

- Text to check: required; 1 to 50,000 characters after trimming.
- Context: up to 2,000 characters.
- Text to humanize: required; 1 to 50,000 characters.
- Tone: 1 to 100 characters (from the choice list).
- Detection feedback: up to 5,000 characters (built from the estimate).
- Instructions: up to 2,000 characters.

## Example record

This is an **Example** of the draft, with made-up values and a short text.

```
step: "detect"
originalText: "In conclusion, communication is not merely a soft skill."
text: "In conclusion, communication is not merely a soft skill."
context: "A draft for my team newsletter."
tone: "casual"
instructions: ""
detect:
  ai_score: 0.72
  verdict: "Likely AI"
  reason: "Stacked transition phrases and a formal closing line."
  flagged_patterns: ["In conclusion"]
  suggested_changes: ["Use a short, direct closing sentence."]
humanize: null
recheck: null
```

## What is sent out

- **To the AI model (server, check):** the text to check and the context (if any). Sent once per check, and again for the re-check of a rewrite.
- **To the AI model (server, rewrite):** the text to rewrite (the checked text, or the last rewrite), the tone, the feedback built from the estimate, and the instructions (if any).
- **Nothing is sent while typing.** Nothing is sent to any other service.
- **Not sent:** the saved draft as a whole, the other results, or any other app's data.

## Data received

- The estimate and the rewrite, as structured results, stored in the draft (section 1) and shown on the page.

## Lifecycle

- **Created:** the draft on the first change to any field.
- **Changed:**
  - A successful check replaces the estimate and clears the rewrite and the re-check.
  - A successful rewrite replaces the rewrite and clears the re-check; the re-check then runs and fills it.
  - **Rewrite again** replaces the rewrite; **Edit in text box** changes the text box only.
- **Deleted:** **Start over** resets the draft to the starting values (the history of results is not kept).
- **Exported:** **Download** saves the rewrite as `rewritten-text.md`. **Copy** copies it to the clipboard. The estimate is not exported.
- **Old records:** the type's comments say drafts saved before `text`, `context`, `tone` and `instructions` were added still load, with the fallbacks listed in section 1 (for example, the checked text stands in for a missing `text`). The loader itself was not run on an old draft.

## Links to other apps' data

None. The draft is private to this browser and this page.

## Open questions

- The draft is not encrypted in the browser. Anyone with access to the browser profile can read the saved text.
- The estimate and confidence values are the model's own; the app does not measure their accuracy.
