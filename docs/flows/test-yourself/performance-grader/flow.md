# Performance Grader: flow

One route, `/test-yourself/grader`. The steps are in the order a person meets them.

## Steps

1. **Open the app**. The page opens on the session list for this tool ("Your grading sessions").
   - Branch: "Continue" opens a session; "New session" creates one.
2. **Enter the question and the answer** (page 1). Optionally attach a photo of a handwritten answer, and open "Goal, situation and level" to add an objective, a situation or a level.
   - Branch: "Fill in an example" fills the form, only while it is empty.
3. **Press "Grade my answer"**.
   - Branch: an empty answer with no photo stops the request with a message.
   - Branch: validation messages stop the request.
   - Branch: while running, the busy banner shows and "Stop waiting" is available.
4. **Read the grade** (page 2): the score, the band, whether the objective was met, the trail, the fix, the detail, and the stronger answer.
5. **Try again**: change the answer and grade again, or press "Regenerate" to grade the same inputs again.

---

## Page 1: Form (and empty result)

**Identity**

- Route: `/test-yourself/grader`.
- Source: `webui/src/app/(authenticated)/test-yourself/grader/page.tsx` (server component) renders `webui/src/features/practice/grader/components/pages/GraderWorkbench.tsx` (client component) inside `ToolSessions`.
- Route group: `(authenticated)` and `test-yourself` are folders. The real URL is `/test-yourself/grader`.

**Purpose**: collect the question, the answer and optional context, and get a grade with what to fix.

**Layout regions**

1. Page heading and description (from the shell).
2. Draft status and controls in the header.
3. The form column: "Fill in an example" (empty form only), "Question or task", "Your answer", the photo panel, the "Goal, situation and level" panel, the submit row.
4. The result column: the empty example grade, or the report (page 2).

**On-screen text**

- Heading: "Performance Grader" (`GraderWorkbench.tsx`, prop `title`; `page.tsx`, `SetPageTitle`).
- Description: "Find out how good your answer is, what to fix first, and what a stronger one looks like." (`GraderWorkbench.tsx`).
- Session list: heading "Your grading sessions"; description "Score your answer, see what to fix first, and compare it with a stronger one." (`page.tsx` metadata).
- "Fill in an example" (button, shown only while the question, answer, objective and situation are all empty).
- Example values (filled in by that button): Situation "A customer is angry that their order arrived late."; Question "How would you de-escalate this situation?"; Objective "Calm the customer and offer a resolution"; Answer "I would listen and offer a refund.".
- "Question or task", placeholder "What were you asked? e.g. How would you de-escalate an angry customer?".
- "Your answer", placeholder "Type or paste your answer.".
- Photo panel: summary "Attach a photo of your answer (optional)", or "Photo attached: {file name}". Inside: label "Answer image", hint "PNG, JPG, or WEBP up to 8 MB: handwriting, a diagram, or a screenshot. Not saved between visits.".
- "Goal, situation and level" panel: summary shows the level (for example "· intermediate"). Inside:
  - "What a good answer must achieve (optional)", placeholder "e.g. Calm the customer and offer a resolution".
  - "Situation (optional)", placeholder "e.g. A customer's order arrived late".
  - "Expected level" (select): Beginner, Intermediate, Expert; custom placeholder "e.g. master-level".
- Note under the button: "Your question, answer and any photo are sent to the AI model set for your account. The grade is AI-generated."
- Submit: "Grade my answer". While running: "Grading…".
- Validation messages (`GraderFormSchema` in `types/index.ts`):
  - "Enter the question or task you answered" (question required).
  - "Keep the question under 2000 characters".
  - "Keep the answer under 5000 characters".
  - "Keep the goal under 1000 characters".
  - "Keep the situation under 500 characters".
  - "Expected level is required" and "Expected level is too long".
- Answer box message when nothing to grade: "Type your answer, or attach a photo of it below."
- Photo messages (`lib/image.ts`): "That file is not an image. Choose a PNG, JPG, or WEBP image."; "That image is over 8 MB, so it was not added. Choose a smaller image.".
- Empty result (`GraderExample` in `GraderReport.tsx`):
  - Heading "No grade yet".
  - Text "This is a made-up example. Yours will look like this once you grade an answer.".
  - Example: "4.5" and "/ 10 · Partly right · Objective not met"; "Fix this first: " followed by "Name the customer's frustration before you offer anything."; and "You also get strengths, weaknesses, how to improve, and a stronger answer to compare with.".
- Draft status: as in the MCQ Generator (`DraftStatus.tsx`), with "Reset to defaults" and "Clear saved draft" (two taps).

**States**

- **Empty**: the "Fill in an example" button and the example grade.
- **Loading**: busy banner "Scoring your answer against the objective. Your text is with the AI model now." and "Stop waiting". After stopping: "Stopped waiting. The server may still finish, and nothing new is shown.".
- **Error**: red alert under the button with the error text. The answer is kept.
- **Success**: page 2 replaces the example.

**Actions**

- "Grade my answer": validates, then grades. Undo: grade again with a new answer; the trail keeps the earlier tries.
- "Fill in an example": fills the form. Undo: edit the fields.
- Photo: choose or remove. Undo: choose another.
- Draft controls: "Reset to defaults" (two taps) clears the form, the photo and the grade.

**Data on this page**: see `data.md`.

---

## Page 2: Report

**Identity**

- Same route. The report replaces the example on the same page.
- Source: `webui/src/features/practice/grader/components/results/GraderReport.tsx`.
- Client component.

**Purpose**: show how good the answer is, the one thing to fix first, and the detail, with the stronger answer folded away until the person wants it.

**Layout regions**

1. Score row: the score, the band bar, and the objective badge.
2. The trail (only when there is more than one try).
3. "Fix this first".
4. Strengths and weaknesses side by side.
5. "How to improve".
6. Folded: the stronger answer, and the full analysis.
7. The AI note and the result actions.

**On-screen text**

- Score: the number with one decimal, then "/ 10".
- Band word, under the score: "Solid" (7 and up), "Partly right" (4 to under 7), "Needs work" (under 4).
- Objective badge: "Objective met" or "Objective not met".
- Trail section heading: "Your tries on this question". Summary: "Best X.X", then "up X.X on the last try" or "down X.X on the last try" when the change is not zero.
- Trail chart: labelled "Scores, oldest first". Note: "Latest try is the darkest bar. Regenerating the same answer updates its bar.".
- "Fix this first" (heading).
- "Strengths" and "Weaknesses" (headings, each with a list).
- "How to improve" (heading).
- Folded "Compare with a stronger answer (AI-written)". Inside: "Written by the AI model to show the target. Use it to compare, and write your own version.".
- Folded "Full analysis".
- Note: "AI-generated. Check the grade before you rely on it.".
- Result actions: "Regenerate", "Copy", "Download" (`grade.md`).

**States**

- **One try**: no trail section.
- **Several tries**: the trail section with the chart.
- **Objective met or not**: the matching badge.
- **Regenerating**: "Regenerate" is disabled while the run works.

**Actions**

- "Regenerate": grades the current inputs again. Replaces the grade, and updates the last point of the trail when the answer is unchanged.
- "Copy" and "Download": copy or save the grade as Markdown, with headings "Fix this first", "Analysis", "Strengths", "Weaknesses", "How to improve" and "A stronger answer (AI-written)". No data change.
- Folded parts: open or close. No data change.
- "Improve my answer" (phone only): returns to the form.

**Data on this page**: see `data.md`.

---

## Feedback view (used by the Theoretical Questions card)

- Source: `webui/src/features/practice/grader/components/results/GraderFeedback.tsx`.
- Headings (read in source): "Fix this first", "How to improve", and folded "Compare with a stronger answer" and "Full analysis".
- The full list of its text is not copied here; see the source file.
