# Say It Straight: flow

## Pages in order

1. Setup form (route `/communicate/clarity-trainer`). The person sets up a scenario and sees the progress list below the form.
   - Branch: if a round already exists, the result panel shows that round instead of the sample.
   - Branch: if no round exists, the result panel shows the sample screen (`ClaritySample`).
2. Round (same route, result panel). The person sees the scenario, writes a reply, and submits it for feedback.
   - Branch: "New scenario" asks for confirmation first, then returns to step 1.
3. Coach report (same route, result panel). Shows the evaluation of the latest attempt, with the option to ask for a rewrite or a gold-standard example.

## Page spec: Say It Straight (route `/communicate/clarity-trainer`)

### Identity

- Route: `/communicate/clarity-trainer`.
- Source: `webui/src/app/(authenticated)/communicate/clarity-trainer/page.tsx` (route page, server component) and `webui/src/features/practice/clarity-trainer/components/pages/ClarityTrainerPage.tsx` (client component, marked `"use client"`).
- Route group: `(authenticated)`, not part of the URL.

### Purpose

Let the person practise making a point first, in fewer words, against a short work scenario.

### Layout regions

1. Page header with the title and the draft status indicator (top right).
2. Setup form (left on wide screens, full width on phones), with the real-situation text box, a "More options" panel, and the form actions.
3. Progress list under the form.
4. Result panel (right on wide screens, below the form on phones): the round, or the sample.

### On-screen text

Header and shell (`ClarityTrainerPage.tsx`):

- Title: "Say It Straight"
- Description: "Learn to make your point first, in fewer words. Answer a work situation, see what to cut, and try again until it is tight."
- Back label: "Back to setup"
- Busy labels (shown in the status line while a step runs):
  - "Setting the scene…"
  - "Checking clarity, tone and length…"
  - "Tightening your response…"
  - "Writing a gold-standard example…"

Setup form:

- Text box label: "Something real you need to say (optional)"
- Text box placeholder: "e.g. Tell my manager the report will be two days late because the data arrived late."
- Text box hint: "Rehearse it here first. Leave empty for a made-up situation. Do not include anything confidential."
- "More options" panel summary: "More options"; when closed, a short hint reads "Listener, channel, length"
- Fields in the panel: "Difficulty", "Ideal length", "Type of situation", "Who you are speaking to", "Channel", "Your role (optional)".
- Custom placeholders: "e.g. Quarterly business review, Vendor dispute", "e.g. Head of Legal, Parent, Hiring panel", "e.g. Slack huddle, Voicemail, Town hall"; role placeholder "e.g. Software engineer, manager"; role hint "Your role or industry helps the scenario feel real."
- Submit button: "Start practising"; while pending: "Setting the scene…"
- Note under the button: "What you enter here and your answers are sent to your AI model."

Confirm dialogs (browser `window.confirm`):

- With attempts: "Discard this scenario and your N attempt(s)? This cannot be undone." (plural "attempts" when N is not 1)
- Without attempts but with text: "Discard this scenario and the text you wrote? This cannot be undone."
- Clear progress: "Clear your progress for this session? Scores and filler-word counts will be removed. Your scenarios are not affected."

States:

- Empty: the sample screen (`ClaritySample`) is shown. Its text was not read; see open questions.
- Loading: the status line names the step (see busy labels above). The form stays visible; its fields are disabled while a scenario is being set up.
- Error: the form actions show the error from the request. The typed text is kept. Exact error wording comes from the action layer (`UserFacingError` messages and `safeAction` fallbacks, such as "Invalid scenario request" or "Invalid clarity evaluation"). The front end is not shown the raw error for every case.
- Success: the round appears with the scenario. After an evaluation, the coach report appears, with the next actions "rewrite" and "gold-standard example" and "New scenario" (button labels in `ClarityTrainerResult.tsx`, not read in full).

Actions:

- "Start practising": creates a scenario. If work exists, it asks for confirmation first. Then it replaces the round.
- Submit reply: sends the trimmed reply for evaluation. Empty replies are ignored. The text stays in the box.
- Rewrite: asks for a tightened version of the latest attempt. It does nothing when there are no attempts.
- Gold-standard example: asks for one example per round. It does nothing when one already exists.
- "New scenario": confirmation first, then clears the round and the reply box.
- "Clear progress": confirmation first, then empties the progress list.

Data on this page: see [data.md](data.md).
