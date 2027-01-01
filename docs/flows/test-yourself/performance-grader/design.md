# Performance Grader: design

This file describes how the Performance Grader looks and behaves. The project rules are in `webui/AGENTS.md` (section "UI and UX rules").

## Layout on desktop

- **Two columns** from the large breakpoint (`lg`): the form on the left (about 380 pixels, sticky), the report on the right. Grid in `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx`.
- **Report**: one card. Inside it, the score row comes first, then the trail, the fix, the two lists side by side (from `sm` up), the how-to, and the folded parts.
- **Prose width**: the detailed feedback and the folded texts are capped at about 75 characters wide (`max-w-[75ch]`), for reading.
- **Session list**: one centred column before the form.

## Layout on a phone

- **Two pages** (below `lg`): the form page with "Grade my answer" at the end, and the report page. "Improve my answer" returns to the form with the inputs kept; "View last result" opens the last report.
- **Strengths and weaknesses**: stacked, one above the other, below `sm`.
- **Submit button**: sticky at the bottom of the screen while the form is open.
- **Touch size**: 44 pixels for buttons and fields on tablets and landscape phones (`layout.tsx`).

## Patterns and where they appear

- **Score row**: a large number with "/ 10", a band label and bar, and an objective pill. The pill has a check or a cross, so the meaning does not depend on colour.
- **Trail chart**: a row of thin vertical bars, one per try, each with its score above it. The latest try is a darker bar. Shown only with two or more tries.
- **Fix card**: a card with a thin primary border and primary tint, with a target icon. Shown only when a fix exists.
- **Strengths and weaknesses cards**: two side-by-side cards, one tinted green and one tinted red, each with an icon heading.
- **Folded panels**: "Goal, situation and level" and "Attach a photo of your answer (optional)" on the form; "Compare with a stronger answer (AI-written)" and "Full analysis" on the report. Native disclosures.
- **Example card**: a dashed-border card with a made-up grade, labelled as an example.
- **Two-tap confirm**: "Reset to defaults" and "Clear saved draft".

## Colour roles

- **Primary action**: "Grade my answer", the fix card's target icon and border, the latest trail bar. Tokens: primary.
- **Success** (Solid): the score and bar for 7 and up, the strengths card, the "Objective met" pill. Tokens: success.
- **Partly right**: the bar for 4 to under 7 uses the primary colour, and the score uses the text colour. Tokens: primary and foreground.
- **Needs work**: the score, bar, weaknesses card and "Objective not met" pill. Tokens: destructive.
- **Muted text**: hints, the trail note, the AI note, the example note. Tokens: muted-foreground.
- **Trail bars before the latest**: a muted, translucent foreground tint.

## Type and spacing

- The score is a large, bold number with tabular figures so digits line up.
- Field text is 16 pixels on phones and tablets.
- Report sections are separated by a gap of about 16 to 20 pixels.
- Lists in the cards are indented with a bullet.

## Interaction rules

- **Band meaning is not only colour**: each score has a word ("Solid", "Partly right", "Needs work") and each objective has a word.
- **Trail**: shows the change from the last try as "up" or "down", with the number. A regenerate of the same answer does not add a point.
- **Folded strong answer**: the stronger answer is folded and labelled as AI-written, so it is not mistaken for the person's own answer. The text under it says to use it to compare, and to write one's own version.
- **Destructive actions**: "Reset to defaults" and "Clear saved draft" use two taps.
- **Photos**: a photo of the wrong type or size is refused at once, with a message, and the photo panel opens to show the error.
- **Keyboard**: every control is a button, a field or a disclosure. The grade is not a live region, so it is announced only when the report appears (the busy banner is a status).
- **Screen readers**: the trail list has the label "Scores, oldest first". Errors use `role="alert"`. Icon-only parts are hidden from assistive technology with `aria-hidden` or have labels.
- **Reduced motion**: the score bar animates only with `motion-safe:transition-all`.

## Exceptions to `webui/AGENTS.md`

The workbench carries an "Adopted design (design-lab, 2026-12-30)" comment. Its stated differences:

- **A labelled trail of tries** on the same question. Reason in the code: to see progress; the field is optional, so older drafts still load.
- **A worked example instead of a sentence** when there is no grade. Reason in the code: the person sees what a grade looks like first.
- **A word for the score band**, next to the colour. Reason in the code: colour is not the only signal.
- **Token colours only**, with no fixed colour codes in the report. Reason in the code: the theme tokens.
- **The stronger answer labelled as AI-written**. Reason in the code: not to present AI output as the person's own answer.

Not an exception: the AI note, the data note, the two-tap confirm and the 44-pixel touch targets follow `AGENTS.md`.
