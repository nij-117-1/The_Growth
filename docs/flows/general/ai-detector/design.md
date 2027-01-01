# AI Detector: design

## Layout

### Desktop (1366 by 768 and wider)

- The explainer shell's two columns: **Your text** on the left (the form), and the results on the right. The results stack in one column.
- The header has the title, the description, and the draft status control on the right.
- The text box is at least 12rem tall (`min-h-48`).
- The estimate card comes first, then the marked text, then the rewrite controls. After a rewrite: the comparison, the rewrite card, and the rewrite-again disclosure.
- The right column can be long; the estimate and the rewrite use disclosures to keep it short.

### Phone

- Two views: the form (back label **Edit text**) and the results. The shell's phone buttons move between them.
- Touch targets are 44px (`h-11`) up to `lg`; from `lg` up buttons shrink to 32px (`lg:h-8`) or 36px (`lg:h-9`).
- The form's summary rows (**Add context (optional)**, **Not happy? Rewrite it again**) are 44px tall.
- Result actions (**Copy**, **Download**) are 44px squares on small screens (`max-sm:size-11`), with their words hidden below `sm`.
- The tone select is full width on phones and 10rem from `sm` up.

## Patterns

- **Form field** with a word-count hint and a restore note.
- **Disclosure:** **Add context (optional)** and **Not happy? Rewrite it again** (native `details`).
- **Estimate card:** a title, a verdict badge, a score bar, a disclaimer, the reason, and two lists (flagged patterns open, suggested changes closed).
- **Marked text:** the checked text with flagged phrases highlighted in place.
- **Score bar:** a percentage with a coloured bar. Two bars side by side for the comparison.
- **Rewrite card:** the rewritten text with a result toolbar (Copy, Download) and **Edit in text box**.
- **Empty state:** a dashed card with an icon, a heading, an explanation and one outline button.
- **Alert:** red-bordered inline box for the check or rewrite failure.

## Colour roles

- **Primary action:** **Check text** (the form's submit button).
- **Secondary action:** **Humanize and re-check**, **Rewrite again** (outline buttons, with the rewrite controls).
- **Verdict colours:**
  - **Reads like AI**: destructive border and tint.
  - **Reads like a person**: success border and tint.
  - **Unclear or mixed**: amber border and tint.
- **Score bar:** destructive at 70% and above; amber from 40% to 70%; success below 40%.
- **Error:** the failure alert (destructive border and tint).
- **Muted text:** the word count, the disclaimers and the notes.
- Verdict and score colours are the only colour signals; the verdict text is always shown with the colour.

## Type and spacing

- Score values are bold and tabular, so they line up.
- Section headings are small and semibold; notes are extra-small muted text.
- The form uses a four-unit gap; result cards use a four-unit gap between cards.

## Interaction rules

- **Check text** is the single primary action. Rewrite steps appear only after a check.
- **Progressive disclosure:** context, the flagged-pattern list (opened on the first estimate only), the suggested changes, and the rewrite-again controls are collapsed by default.
- **Destructive actions:** **Start over** and **Clear** use the two-tap pattern (**Tap again to reset**, **Tap again to clear**).
- **AI labelling:** the form note says the text is sent to the model; the rewrite card says **Written by AI**; the estimate says it is a guess, not proof.
- **Honest comparison:** the before and after headline uses a 10-point margin; smaller differences read as **No clear change in the score**.
- **Keyboard and screen readers:** the disclosures and buttons have visible focus rings. The restore note is a `role="status"` line; errors use `role="alert"`; the marked-text region and rewritten-text region are labelled.
- **Reduced motion:** the chevron and the spinner use the reduced-motion classes (`motion-safe`, `motion-reduce`).
- **Light and dark:** theme tokens for surfaces and text; the verdict colours include a dark-mode variant for the amber label.

## Exceptions to webui/AGENTS.md

- The code has an **Adopted design** comment (design-lab, 2026-12-30). It marks the checked text with the flagged phrases in place (**MarkedTextCard**), explains why the example button is off once text is typed, and keeps the shared two-column shell, a single **Check text** action and the rewrite flow. These differences are intentional.
- The verdict and score colours use fixed palette classes (for example `bg-amber-500/10`, `bg-success/10`) rather than only theme tokens. The reason is not given in the code. Not changed here.

## Open questions

- Colour contrast of the amber and success tints, in both modes, was not checked in a browser.
- The phone view switch and the marked-text layout on a small screen were not run; checked by reading the classes.
