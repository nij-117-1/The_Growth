# AI Detector: flow

## Steps

1. **Open the page** at `/general/ai-detector`.
   - The saved text and results come back from this browser.
   - With nothing saved, the right panel shows **Check a text, then humanize it** and the button **Fill in an example**.
2. **Paste or type the text** in **Your text** (placeholder **Paste an email, essay, post or report…**).
   - The hint under the box counts the words: **Longer samples (80 words or more) give a steadier estimate.** when empty; **<n> word(s). Short text is very hard to judge, so treat the score with extra caution.** under 80 words; **<n> words** at 80 or more.
   - Branch: empty text shows **Paste the text you want to analyze**; over 50,000 characters shows **Maximum 50,000 characters**.
3. **Add context** (optional): open **Add context (optional)** and type where the text came from, or what worries you (placeholder **Where the text came from, or what worries you about it…**). Up to 2,000 characters.
4. **Press Check text.** The button shows **Checking…**, and the progress box says **Checking your text…**. **Stop waiting** is offered.
   - Branch: the check fails: a red alert with **The check did not finish. Your text is kept, so try again.** The text stays.
5. **Read the estimate.** The estimate card shows its verdict (**Reads like AI**, **Reads like a person**, or **Unclear or mixed**), the **AI-like score** as a percentage, the reason, **Flagged patterns (<n>)** (open) and **Suggested changes (<n>)** (closed). The text is shown again with the flagged phrases marked.
6. **Make it sound more natural** (optional): choose a **Tone** (**Conversational**, **Casual**, **Professional**, **Academic** or **Witty**), and optionally add **Instructions (optional)** (placeholder **Keep it under 100 words…**). Press **Humanize and re-check**.
   - While the rewrite runs, the progress box says **Rewriting your text…** and the button says **Rewriting…**. While the re-check runs, the progress box says **Checking the rewrite…** and the panel shows **Scoring the rewrite…**.
   - Branch: the rewrite fails: **The rewrite did not finish. Your text is kept, so try again.**
7. **Read the before and after.** When the re-check is done, the comparison shows both scores and a headline (for example **The rewrite reads less AI-like (down <n> points)**, or **No clear change in the score** for a change of less than 10 points).
   - Branch: if the re-check did not run, the line **The rewrite has not been checked yet.** with **Check the rewrite** appears.
8. **Use the rewrite:** the card **Rewritten text** (marked **Written by AI**) has **Copy**, **Download** (a `rewritten-text.md` file) and **Edit in text box**.
9. **Rewrite again** (optional): open **Not happy? Rewrite it again**, then press **Rewrite again**. It improves the latest rewrite, using the latest feedback, and replaces the rewrite.
10. **Start over:** the status control's reset (tap twice to confirm) or clear clears the text, the results and the context.

## Page: AI Detector

### Identity

- Route: `/general/ai-detector`.
- Source: `webui/src/app/(authenticated)/general/ai-detector/page.tsx` (server component; renders the client page).
- Route group: `(authenticated)`. The real URL is `/general/ai-detector`.
- Component: `webui/src/features/utilities/ai-detector/components/pages/AiDetectorPage.tsx` (client).

### Purpose

Estimate how AI-written a text reads, show the phrases behind the estimate, and rewrite the text in a chosen tone with a before-and-after check.

### Layout regions

1. Page header: title, description (**See how AI-written your text reads and why, then rewrite it in a more natural voice. Detection is an estimate, never proof of who wrote something.**), and the draft status control.
2. Form side: **Your text**, the restore note, **Add context (optional)**, the **Check text** row with its note.
3. Result side: the empty state, or the estimate, the marked text, the rewrite controls, the rewrite card, the comparison, and the rewrite-again disclosure.

### On-screen text

Page and shell (`AiDetectorPage.tsx`):

- Title **AI Detector**.
- Description **See how AI-written your text reads and why, then rewrite it in a more natural voice. Detection is an estimate, never proof of who wrote something.**
- Busy labels **Checking your text…**, **Rewriting your text…**, **Checking the rewrite…**.
- Back label on phones **Edit text**.

Text box:

- Label **Your text**. Placeholder **Paste an email, essay, post or report…**.
- Hints: **Longer samples (80 words or more) give a steadier estimate.**; **<n> word** or **<n> words**, then **Short text is very hard to judge, so treat the score with extra caution.** under 80 words; **<n> words** (with a thousands separator) at 80 or more.
- Restore note **Text changed since the last check.** and button **Restore checked text**.

Context:

- Disclosure **Add context (optional)**. Label **Context**. Placeholder **Where the text came from, or what worries you about it…**.

Submit row:

- Button **Check text**, pending **Checking…**. Note **Your text is sent to the AI model when you press Check.**

Empty result (`AiDetectorResultPanel.tsx`):

- Title **Check a text, then humanize it**.
- Text: “You get an estimate with the phrases behind it, for example stacked “Furthermore… Moreover… In conclusion”. One more click rewrites the text and checks it again.”
- Button **Fill in an example**; note **The example is for an empty text box, so your text is not replaced.**

Estimate (`DetectionResultCard.tsx`):

- Title **Estimate for your text** (or **Your original text** and **The rewrite** in the comparison section).
- Verdict badge **Reads like AI**, **Reads like a person**, or **Unclear or mixed**.
- Score bar label **AI-like score**, with the percentage.
- Disclaimer **An AI model’s guess, not proof. It can flag human writing and miss AI writing, so don’t use it to accuse anyone.**
- Lists: **Flagged patterns (<n>)** and **Suggested changes (<n>)**.

Marked text (`MarkedTextCard.tsx`):

- Heading **Your text, with flagged phrases marked**; region label **Your text with flagged phrases marked**.

Rewrite controls (`HumanizeControls.tsx`, `AiDetectorResultPanel.tsx`):

- Heading **Make it sound more natural**. Text **Rewrites the checked text using the notes above, then checks the rewrite.**
- Tone label **Tone**; options **Conversational**, **Casual**, **Professional**, **Academic**, **Witty**.
- Instructions label **Instructions (optional)**; placeholder **Keep it under 100 words…**.
- Buttons **Humanize and re-check** (first rewrite), **Rewrite again** (after a rewrite), pending **Rewriting…**.
- Not yet checked: **The rewrite has not been checked yet.** with **Check the rewrite**.
- Re-check progress: **Scoring the rewrite…**.
- Rewrite-again disclosure **Not happy? Rewrite it again**. Text **Improves the rewrite above and replaces it. Copy it first if you want to keep it.**

Rewrite card (`RewriteCard.tsx`):

- Heading **Rewritten text**. Note **Written by AI. Check it still says what you mean before you use it.**
- Button **Edit in text box**. Shared result buttons **Copy** (or **Copied**) and **Download** (label **Download**, with the file name `rewritten-text.md`).

Comparison (`ScoreComparison.tsx`, `DetectionResultCard.tsx`):

- Headline: **The rewrite reads less AI-like (down <n> points)**, **The rewrite reads more AI-like (up <n> points)**, or **No clear change in the score**.
- Bars: **Before: <verdict label>** and **After: <verdict label>**.
- Note **Estimated by the same AI model that wrote the rewrite. Other detectors may disagree.**
- Disclosure titles **Why these scores** (after a re-check) or **Why this score** (before).

Errors and messages:

- **Paste the text you want to analyze**; **Maximum 50,000 characters**; **Maximum 2,000 characters**; **The text to humanize is required**; **Maximum 5,000 characters**.
- **The check did not finish. Your text is kept, so try again.**; **The rewrite did not finish. Your text is kept, so try again.**

### States

- **Empty:** **Check a text, then humanize it** with the example button. Nothing is sent until **Check text**.
- **Loading:** the progress box names the step (**Checking your text…**, **Rewriting your text…**, **Checking the rewrite…**); the text box is disabled while a request runs; **Stop waiting** is offered.
- **Error:** a red alert names the failed step and keeps the text. Validation messages appear under the field.
- **Success:** the estimate, the marked text, the rewrite card and, after the re-check, the comparison.

### Actions

- **Check text:** sends the text and context for an estimate. One AI request. No confirm.
- **Restore checked text:** puts back the last checked text. No confirm.
- **Humanize and re-check / Rewrite again:** one rewrite, then an automatic re-check. Replaces the rewrite. No confirm.
- **Check the rewrite:** re-checks the current rewrite. One AI request.
- **Copy / Download:** copies or saves the rewrite. No confirm.
- **Edit in text box:** moves the rewrite into the text box, so the next check uses it.
- **Fill in an example:** only when the text box is empty.
- **Reset to defaults / Clear** (status control): both start over; reset asks for a second tap (**Tap again to reset**); clear asks for a second tap (**Tap again to clear**).
- **Stop waiting:** leaves a long wait. The request may still finish on the server.

### Data on this page

See `data.md`.
