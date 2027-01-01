# AI Detector: architecture

## Parts

- **Page route** `webui/src/app/(authenticated)/general/ai-detector/page.tsx`: a server component that sets the browser title and renders the client page. It loads no data itself.
- **AiDetectorPage** `webui/src/features/utilities/ai-detector/components/pages/AiDetectorPage.tsx` (client): the text box, its word count and hints, the restore control, the context disclosure, the **Check text** button, and the shell (`ExplainerPageShell`) with the draft status control.
- **AiDetectorResultPanel** `.../components/pages/AiDetectorResultPanel.tsx` (client): the right-hand panel. Shows the empty state with the example button, the estimate, the rewrite controls, the rewrite card, the comparison, and the rewrite-again disclosure.
- **HumanizeControls** `.../components/HumanizeControls.tsx` (client): the tone select, the instructions field, and the rewrite button.
- **Result cards** (`.../components/results/`):
  - `DetectionResultCard.tsx`: the estimate (title, verdict badge, score bar, the disclaimer, the reason, the flagged patterns and the suggested changes).
  - `MarkedTextCard.tsx`: the checked text with the flagged phrases marked in place.
  - `RewriteCard.tsx`: the rewritten text, with copy and download, and **Edit in text box**.
  - `ScoreBar.tsx` and `ScoreComparison.tsx`: the percentage bar, and the before and after reading with a plain headline.
  - `verdict.ts`: the verdict wording and colours (the model's own verdict values are kept as stored).
- **useAiDetectorWizard** `.../hooks/useAiDetectorWizard.ts` (client hook): holds the saved draft, and runs the three requests (check, rewrite, re-check) with their pending and error states. A rewrite is always followed by a re-check of the new text.
- **detectTextAction** `.../actions/detect.ts` (Server Action): checks the input and asks the model for the estimate.
- **humanizeTextAction** `.../actions/humanize.ts` (Server Action): asks the model for the rewrite.
- **asActionResult** `.../actions/run.ts` (server-only): wraps each action with a 90-second limit and turns a failure into a message value.
- **Prompts** `.../lib/prompts.ts`: the instructions, the output schema and the field order for each action.
- **Timeout helper** `.../lib/with-timeout.ts`: stops a wait after the time limit.
- **Marked text** `.../lib/highlight.ts`: finds the flagged phrases in the text, so they can be marked in place.
- **Catalogue** `.../lib/catalog.ts`: the tool's registry entry for the General hub.
- **Types** `.../types/index.ts`: the form and response schemas, the saved draft shape, tone options, the feedback format, the word count and the short-text limit (80 words).
- **Shared pieces**: `usePersistedState` and `useToolRequest` and `ExplainerPageShell`, `DraftStatus`, `FormActions`, `fields.tsx`, and `ResultActions` in `webui/src/features/learning/explainer/`.

## Server and browser split

- **Browser:** the text box, the draft (saved in this browser), the result cards, the marked text, copying and downloading the rewrite, and the comparison. The browser builds the feedback text from the estimate and sends it with the rewrite request.
- **Server:** the two model actions. The server validates the input, calls the model through `runStructured`, and returns a value. The browser never holds the model key.
- **Why it matters:** the text leaves the browser only when the person presses **Check text**, **Humanize and re-check**, **Rewrite again** or **Check the rewrite**. Nothing is sent while typing.

## Request paths

Check:

```
Check text → AiDetectorPage.submit (DetectFormSchema: text 1 to 50,000 characters; context up to 2,000)
  → wizard.detect.execute → detectTextAction (server)
  → DetectFormSchema.safeParse → asActionResult (90-second limit)
  → getLlmForCurrentUser (identity, per-user AI limit, model)
  → runStructured (sections "Text to check", "Additional comments"; schema; one forced tool call report_ai_detection; temperature 0.2)
  → { ok, data: ai_score, verdict, reason, flagged_patterns, suggested_changes }
  → browser: draft.detect set; originalText set; any rewrite and re-check cleared
```

Rewrite and re-check:

```
Humanize and re-check / Rewrite again → runRewrite(again)
  → source = original text (first rewrite) or the last rewrite (again)
  → feedback = detect (first) or recheck or detect (again), formatted as "Flagged: …" and "Suggested: …" lines (max 5,000 characters)
  → humanize.execute → humanizeTextAction (server) → runStructured
      (sections "Text to humanize", "Target tone", "Detection feedback", "Additional comments"; tool return_humanized_text; temperature 0.7)
  → browser: draft.humanize set, recheck cleared
  → recheck.execute (automatic) → detectTextAction on the rewrite → draft.recheck set
```

Check the rewrite (when the automatic re-check is not run): the same as the re-check above, from **Check the rewrite**.

## Connections to other apps

- None. The text and results are private to this page. No other app reads them, and the app reads nothing from another app.

## AI and external calls

- **AI model (server, estimate):** the person's text (up to 50,000 characters) and the optional context are sent to the model. Temperature 0.2. One forced tool call, `report_ai_detection`.
- **AI model (server, rewrite):** the text to rewrite (the checked text, or the last rewrite), the tone, the feedback from the estimate (flagged patterns and suggested changes, up to 5,000 characters), and any instructions (up to 2,000 characters). Temperature 0.7. One forced tool call, `return_humanized_text`.
- **Re-check:** the rewrite is sent back to the estimate action, so it is sent to the model a second time.
- **What comes back:** the estimate (score from 0 to 1 shown as a percentage, verdict, reason, lists) and the rewrite (text, changes made, and a confidence value).
- **Time limit:** each action stops after 90 seconds. The page shows the failure message and keeps the text.
- **On failure:** **The check did not finish. Your text is kept, so try again.** (estimate) or **The rewrite did not finish. Your text is kept, so try again.** (rewrite). Validation messages are shown under the field.
- **Labelling:** the form note says **Your text is sent to the AI model when you press Check.**; the rewrite card says **Written by AI**; the estimate says it is an AI model's guess.
- eu-compliance-review applies: the person's text (which may be personal, or a private document) is sent to the AI model, and the rewritten text is returned.
