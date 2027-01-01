# Recipes (What Can I Cook?): design

## Layout

**Desktop (1366 by 768 and wider)**
- Two columns from the large breakpoint: the form on the left and the results on the right.
- The results show "Check what I saw" at the top, then the recipe cards. The first card is open.
- Cook mode opens as a large dialog, up to 95% of the screen height with its own scroll.

**Phone**
- One column: form, then results. The example button sits under the list field.
- Buttons and fields are 44px tall. Select triggers and options are 44px.
- Recipe cards are collapsed except the first; tapping the card header opens it.
- Cook mode's step controls are 56px tall so they are easy to tap with wet hands.

## Patterns

- **Explainer shell**: title, description, form and result columns (shared layout).
- **Optional section**: "Preferences" is collapsed with a summary line.
- **Removable tags**: the items as small tags, each with an icon button to remove it.
- **Recipe card**: a disclosure card; the header shows the name and badges.
- **Badge set**: time, difficulty (outline, colour by level) and buying count.
- **Two-column lists**: "From your items" and "To buy" side by side on wider screens.
- **Step view**: one large line of text with a step counter and previous and next buttons.
- **Dialog**: Cook mode and the cookbook form are dialog or inline panels.
- **Radio group**: the dish result choice as outline rows with radio inputs.

## Colour roles

- Primary action: "Find Recipes" and "Next step" (filled).
- Secondary action: "Search again with this list", "Cook mode", "I made it" (outline).
- Difficulty: easy in the primary tint, medium in muted, hard in the destructive colour.
- Food safety: the rules panel uses the destructive border to draw attention.
- Error: destructive text.
- Muted text: hints, the AI note and the footer notes.

Colours are theme tokens.

## Type and spacing

- Recipe names are base size, semi-bold; step text in Cook mode is large (about 24px).
- Spacing 16px between blocks on phones and 24px on desktop.

## Interaction rules

- Removing an item or searching again does not need a confirm; it changes only the list on screen until searched.
- Cook mode's timer shows "Time is up" and keeps the alert until cleared.
- The screen-wake request is made only when the browser allows it and is released when the page is hidden.
- The two-tap delete pattern is used in the other checkers; on this page a cookbook delete control was not found (see the README).
- Keyboard: the dialog and controls are reachable; the radio group uses native inputs.
- Screen readers: "Step {n} of {total}" is a status line; the timer uses `role="timer"` and the finished timer uses `role="alert"`.
- Reduced motion: no motion other than spinners.

## Differences from the project UI rules (`webui/AGENTS.md`)

- The food-safety rules use a destructive border to draw attention. This is a warning colour, not an error, and is a fixed styling choice.
- The step and timer controls are larger than the usual 44px, which is above the minimum and is the kitchen-use case.
- The AI rules are met: the results are labelled AI-generated, the form says what goes to the model, and Regenerate and Search again are offered.
