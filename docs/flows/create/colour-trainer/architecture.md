# Colour trainer: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/create/studio/colour-trainer/page.tsx`. Reads the person's saved studio results on the server. It also creates the first target colour for Match (`randomColour`) and the first Opposite round (`complementRound`) on the server, and passes them down as props. Page title: "Colour trainer | Studio".
- **Screen frame**: this page does not use the shared `ToolFrame`. Its own header and back link are inside `ColourTrainer.tsx`, using `FeaturePage` and `PageHeader` from `webui/src/features/common/components/`. `SetPageTitle` is also placed there.
- **Screen (client component)**: `webui/src/features/gym/studio/components/ColourTrainer.tsx`. Holds the mode switch, the two modes (`Match`, `Opposite`), and the progress panel (`Progress`, `ModeLine`).
- **Match mode**: inside `ColourTrainer.tsx`. Holds the target colour, the guess, the sliders, the score, and the feedback lines.
- **Opposite mode**: inside `ColourTrainer.tsx`. Holds the round (base colour and four options), the picked option, and the answer text.
- **Shared controls**: `Choices` (the mode switch, in `webui/src/features/gym/studio/components/Choices.tsx`) and `Swatch` (a coloured square with a caption, inside `ColourTrainer.tsx`).
- **Result hook**: `webui/src/features/gym/studio/components/results.tsx`. `useResults` adds each new result to the on-screen list at once, saves it, and sets a flag if the save fails.
- **Pure colour rules**: `webui/src/features/gym/studio/lib/colour.ts`. Holds HSL to RGB conversion, the CSS colour text, the colour-difference score (`matchScore`), random colours, and the opposite round (`complementRound`).
- **Feedback rules**: `webui/src/features/gym/studio/lib/colour-feedback.ts`. Holds the closeness words (`closenessWord`), the per-slider feedback lines (`matchFeedback`, `signedGap`), the opposite hue (`oppositeHue`), and the progress summary (`practiceSummary`).
- **Read helper (server only)**: `readStudioResults` in `webui/src/features/gym/studio/data.ts`.
- **Save action (server)**: `logStudioAction` in `webui/src/features/gym/studio/actions.ts`.
- **Stores**: the practice log (`webui/src/features/gym/practice/lib/store.ts`), the session record and activity log (`webui/src/features/gym/progress/lib/store.ts`, then `webui/src/features/activity-log/lib/store.ts`), on the per-user file store.

## Server and browser split

- **Server**: the page read, the identity check, the first random colours, the save action, and file writes.
- **Browser**: the sliders, the score display, the opposite options, the progress panel, and the choice of mode. Colour maths runs in the browser, so the score appears at once without a round trip.
- **Why it matters**: the score is computed in the browser and sent to the server as a number. The server checks that the number is a whole number from 0 to 1000 and that it is not more than the total. It does not recompute the score, so the score could be changed by anyone who edits the request. The stored result is a practice record, not a graded test.
- **Random start**: the first two colours are drawn on the server for each page load, so a reload gives new first colours. Each later round uses the browser's random numbers.

## Request path

```text
Open /create/studio/colour-trainer
  Page (server) → readStudioResults() → validateIdentity() → readPracticeLog(username)
  Page → randomColour() and complementRound() (server random numbers)
  Page → ColourTrainer (browser) with rows, today, and the two first rounds

Check my match (browser)
  Match → matchScore(target, guess) → shows score and feedback
  Match → results.save({activity: "colour.match", correct: score, total: 100})
    → logStudioAction (server action) → validateIdentity() → schema check
    → logPractice → practice-log file; recordSession → activity-log file

Answer in Find the opposite (browser)
  Opposite → picks option → results.save({activity: "colour.opposite", correct: 1 or 0, total: 1})
    → same save path as above
```

## Connections to other apps

- **Craft Studios**: the Drawing and art studio page lists this tool. See [Craft Studios](../craft-studios/README.md).
- **Figure drawing timer**: the same studio, the same frame pattern, and the same save path. See [Figure drawing timer](../figure-drawing-timer/README.md).
- **Practice Log**: reads the same practice log file. The Practice Log app (organise category) is not documented in this folder yet.
- **Activity log**: each check or answer adds one entry. The activity log is not documented as an app here; the code is in `webui/src/features/activity-log/`.

## AI and external calls

- **AI model**: none. Scores and feedback are produced by rules in the browser.
- **External services**: none. The colours are drawn with CSS colour text.
- **User data sent**: the save action receives the activity name, a score (for Match) or 1 or 0 (for Opposite), and the total (100 or 1). No colour values are sent to the server.
- **Failure the person sees**: the round stays on screen. The progress panel shows "Your last result was not saved. You can keep practising."
- **eu-compliance-review applies**: the saved results are personal data linked to the signed-in person.
