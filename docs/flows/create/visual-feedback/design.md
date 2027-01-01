# Visual Feedback: design

The file `webui/src/features/practice/visual-feedback/components/VisualFeedbackPage.tsx` is marked "Adopted design (design-lab, 2026-12-30)". The differences from the project UI rules are listed at the end.

## Layout

**Desktop**

- The shared explainer page shell places the form in the main area and the history and trend in a second area. The result takes the main area once there is a critique.
- Inside the form: skill cards first, then the kind of photo, the photo, the skill name, "More options", and the submit area with its note.

**Phone**

- One column. The skill cards come first, then the form fields in order. The history and the chart come below the form.
- Opening a past critique from the history on a phone shows it inline under its list item (the history hides the inline view from `lg` up, where the result panel is used).

**Tablet and landscape phone**

- The shared Create layout raises the text boxes, selects, and buttons to 44 px tall, and text to 16 px, in this width range. See `webui/src/app/(authenticated)/create/layout.tsx`.

## Patterns

- **Cards:** each skill is a card-like button with its name, latest average, and change line.
- **Segmented control:** the kind of photo is three equal segments in a muted bar, each a radio button, with the chosen one filled.
- **Form:** photo field, skill name field, question field (in "More options"), level select, thumbnail checkbox.
- **Disclosure:** "More options" (native details) with the level shown in its summary.
- **Callout:** "Last time you were asked to fix" is a tinted box with the earlier fixes.
- **Result:** a header row (thumbnail if kept, skill, rubric and average), the badge, the body, the next-step box, and the footer note.
- **History:** a list of critiques; each row opens the critique and has a delete icon.
- **Chart:** the ratings over time for one skill, with a picker when there is more than one skill.
- **Empty state:** a sample critique in a bordered box, labelled "Sample text, not your data."
- **Dialog:** none.
- **Tab:** none.

## Colour roles

- **Primary action:** "Get feedback" (filled).
- **Primary tint:** the "Last time you were asked to fix" callout and the "Your next step" box.
- **Selected segment:** the chosen kind of photo has a primary border and a light primary tint.
- **Badge:** "AI-generated feedback" in a muted outline pill.
- **Warning:** the "Not saved" notice uses the warning tint.
- **Destructive:** the two-tap delete button (filled destructive on the second tap); the error lines.
- **Muted text:** hints, the rated-on line, the footers, and the history count.

## Type and spacing

- Section headings: small, medium or semibold (the loop and history headings are small).
- Result body: small text for the criteria observations; larger for the overall title.
- Spacing: 4 units between the form's blocks; 2 units between the skill cards; 3 units inside the callout.
- Ratings use one decimal place in the averages.

## Interaction rules

- **Destructive action:** delete asks for a second tap, and the second button names the action ("Tap again to delete") and its aria label names the critique.
- **Retake:** the skill and kind of photo are filled from the card; the person still chooses the new photo. Nothing is submitted by the retake action.
- **Keep input:** the photo, the skill name, and the question stay on screen when the request fails. Only a successful request clears the photo and the question.
- **Keyboard:** the segmented control uses real radio inputs (visually hidden) with focus rings; every card and button is reachable.
- **Screen readers:** the busy line has the status role; the errors use the alert role (in the form and the history); each history control has a label that names the critique.
- **Reduced motion:** the spinner stops when reduced motion is set.
- **AI labels:** "AI-generated feedback" badge; the footer says it is an opinion from one photo, not an expert verdict; the note under the submit button says what goes to the model.
- **Safety wording:** for "Stance or posture", the rated-on line, the result footer, and the limits all say a photo cannot judge movement or power and is not a medical or safety check.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

The file's comment names these differences, on purpose:

- **The page starts with the person's skills** (latest rating, change, and one-tap retake), so the loop of fix, drill, and retake is visible.
- **Last time's fixes appear under the skill name** when it matches.
- **The empty result shows a labelled example.**

The comment also says these are kept from the rules:

- **One primary button** ("Get feedback"), the form order, and the AI notes under the button.
