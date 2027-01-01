# AI Detector

## Summary

The AI Detector gives an estimate of how AI-written a piece of text reads, with the phrases behind the estimate. It then can rewrite the text in a chosen tone, using the detector's notes, and check the rewrite again, so the person can see the before and after scores.

The estimate is made by an AI model. The page says so: it is "an AI model's guess, not proof", and it can be wrong in both directions. The app does not use the result to judge anyone.

The text box and the last results are saved in this browser, so they come back on the next visit.

## Where it is reached

- Navigation board: the General category, section **Tools**, as **AI Detector** (`/general/ai-detector`). Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Every URL:
  - `/general/ai-detector` (the only page of this app).
- Redirects from old addresses (`MOVED_ADDRESSES` in `webui/src/features/navigation/lib/app-categories.ts`):
  - `/tools/ai-detector` goes to `/general/ai-detector`.
  - `/utilities/ai-detector` goes to `/general/ai-detector`.
- The General category hub (`/general`) lists it.
- Page title metadata: **AI Detector | Tools**. The on-page title is **AI Detector**.

## Sub-apps, tabs, and modes

None. The page has one flow with steps that appear as results arrive:

- **Check text:** the estimate (score, verdict, reason, flagged patterns, suggested changes), with the text shown again with the flagged phrases marked.
- **Humanize and re-check** (or **Rewrite again** after a first rewrite): rewrites the text and checks the rewrite.
- **Check the rewrite:** shown when a rewrite exists but has not been checked.
- **Before and after comparison:** shown once the rewrite has been checked.
- **Add context (optional):** a disclosure in the form.

## Access

- The page sits in the `(authenticated)` route group. The layout checks sign-in (`validateIdentity`) and account readiness (`requireAccountReady`).
- The two model actions (`detectTextAction`, `humanizeTextAction`) call `getLlmForCurrentUser`, which checks identity and applies the per-user AI request limit. Each action also has a 90-second limit, after which the page shows its error and keeps the text.

## Exits and outcomes

- **Copy, Download** on the rewrite (the shared result buttons; Download saves the rewritten text as a file named from `rewritten-text`).
- **Edit in text box:** puts the rewrite into the text box, so the person can change it and check again.
- **Restore checked text:** puts back the text that was last checked, when the box has changed.
- **Start over** (the status control): clears the text, the results and the context, after a confirm.
- **Fill in an example:** only when the text box is empty; fills a sample paragraph.
- **Leave the page:** the text and results stay in this browser.
- **Outcomes:**
  - An estimate card with a verdict: **Reads like AI**, **Reads like a person**, or **Unclear or mixed**.
  - A rewrite card marked **Written by AI**.
  - A before and after comparison: a headline such as **The rewrite reads less AI-like (down <n> points)**.
  - A failure message in a red alert, with the text kept (**The check did not finish. Your text is kept, so try again.**).

## Index

- `architecture.md`: parts, the server and browser split, request paths, and the AI calls.
- `flow.md`: steps and the page specification.
- `design.md`: layout, patterns, colour roles, and interaction rules.
- `data.md`: the saved draft, the fields of the estimate and the rewrite, and the text sent to the model.
- `requirements.md`: numbered requirements with status.
- Architecture of the whole webui: `../../../webui/architecture.md`.

## Open questions

- The estimate's accuracy was not tested on real texts. The page says it can be wrong; the app does not measure it.
- The detection model and the rewrite model are those set up for the account; the app does not name them.
- The layout at phone widths and the marked-text card were not run in a browser.
- Whether a direct call to the two actions without a session is refused was not tested; the code calls `getLlmForCurrentUser`, which checks identity.
