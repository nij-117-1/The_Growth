# Nutrition checker: design

## Layout

**Desktop (1366 by 768 and wider)**
- Two columns from the large breakpoint: the form on the left, the result on the right.
- On the right, recent checks sit above the result, so the person sees them while reading; the form column scrolls on its own.
- Result cards are one column; inside, "Top gaps" and "Flagged as high" sit side by side.

**Phone**
- One column: form first, then recent checks, then the result.
- Buttons and fields are 44px tall. The result's toolbar buttons are 44px.
- The nutrient list is a stack of rows; the table is hidden below the small breakpoint.

## Patterns

- **Explainer shell**: a title, a description, a form column and a result column (shared layout).
- **Optional section**: "Quantity and goal" is collapsed with a summary line (native disclosure pattern).
- **Example chips**: small outline buttons under the text field.
- **Score chip**: a rounded chip with colour by score and a short description beside it.
- **Status badge**: outline badge coloured by status.
- **Nutrient table**: desktop only; the phone uses a list with the same data.
- **Result card**: one card with sections separated by rules.
- **Recent list**: a bordered list; each row shows the label and the time.

## Colour roles

- Primary action: "Check Nutrients" and "Regenerate" (outline/ghost).
- Score colours: score 1 uses a red tint, 2 orange, 3 yellow, 4 lime, 5 green (text and tint), each with a matching border. These are fixed colours in the component (see the exception below).
- Status colours: "low" amber, "adequate" green, "high" red, "unknown" muted.
- Error: destructive text for form and load errors.
- Muted text: hints, notes and units.

## Type and spacing

- Section headings are small and semi-bold; the score is a chip, not a large number.
- Table numbers use tabular figures.
- Spacing 16px between sections on phones, 24px on desktop.

## Interaction rules

- The check uses the model, so it starts only on a press; nothing runs on its own.
- Clearing the recent checks needs two taps ("Clear history", then "Confirm clear" with "Cancel").
- Regenerate is hidden for saved results opened from history, so the person does not rerun an old form by mistake.
- Copy says "Copied" for a moment and then returns to "Copy".
- Keyboard: all buttons and fields are reachable; the copy status is announced as `role="status"`.
- Reduced motion: no motion beyond the spinner on the submit button.

## Differences from the project UI rules (`webui/AGENTS.md`)

- The result uses fixed red, orange, yellow, lime and green tints for the score chip and for the status badges, rather than only theme tokens. The project rule asks for theme tokens. The component comment does not give a reason; this is an exception to note.
- The AI rule is met: the result is labelled as an AI reading or estimate, the form says what goes to the model, and Regenerate is offered.
