# Battleground Simulator: design

## Layout

Desktop
- Lobby: the form card on the left and the side panel ("What a round looks like" or "Your record") on the right, inside a wide container.
- Battle: a header row, then the front line card (health bars and score strip), then the intelligence and challenge, the move box, and the verdict. Side sections (drill, plan) sit below the challenge.

Phone
- Lobby: the form card stacks above the side panel.
- Battle: the front line stacks first, then the challenge, then the move box. The commit button sits below the box.
- Header buttons are at least 44 pixels tall on phones (`h-11`), and become 32 pixels from the large breakpoint.

## Patterns

- **Form card** with grouped choices: each choice is a legend and a set of radio-style buttons (`Choices`-style groups). The custom field appears with "Or name your own battleground".
- **Front line card**: a bordered card with two health bars and a score strip.
- **Health bar** (`HealthBar`): a labelled progress bar for each side.
- **Disclosure**: "Intelligence to analyse" (open by default), "What happened next" (closed), and the opponent's plan.
- **Move box**: a multi-line field with a commit button and a hint.
- **Verdict card** with a small note ("Judged by AI. Weigh it against your own judgement.") and a listen button.
- **Two-tap button** (`TwoTapButton`): the first tap changes the label to the armed text; a blur cancels it.
- **Record list**: short entries with the outcome, the drill, and "Practise next:".

Where each appears
- Two-tap: "End battle" (battle), "Clear history" (record), and "Enter the battleground" when a battle is open (replace).
- Disclosures: intelligence, verdict details, drill and plan.
- Health bars and score strip: battle only.

## Colour roles

- **Primary action**: the filled primary button ("Enter the battleground", "Commit this move", "Review my decisions").
- **Neutral action**: the outline button for "New battle" and the "Stop waiting" controls; "Stop waiting" is also a ghost button in the review.
- **Armed state**: the two-tap label (shown by the shared `TwoTapButton`; its colour was not checked).
- **Muted text**: notes such as "Judged by AI. Weigh it against your own judgement." and "After-action review, written by AI. Check it against your own judgement.".
- **Error**: the destructive text colour in a box with role "alert".
- **Health bars**: colour roles for the two bars were not checked in the read.

## Type and spacing

- Title: 24px, semi-bold on the lobby; the battle uses the small caption "Battleground Simulator".
- Field text: 16px on touch sizes (the Think layout sets this).
- Buttons: 44 pixels on phones, 32 pixels from the large breakpoint for the header controls.
- Spacing: 4 units between the lobby card and the side panel; 3 units between battle sections.

## Interaction rules

- **Confirm or undo**: "End battle" and "Clear history" need a second tap; "Enter the battleground" asks for a second tap before it replaces an open battle ("Tap again to replace the battle"). A committed move cannot be undone.
- **Progressive disclosure**: the verdict's "What happened next" and the drill are folded.
- **Keyboard**: Ctrl or ⌘ + Enter commits a move. Two-tap buttons can be reached by keyboard.
- **Screen readers**: status text uses `role="status"`; errors use `role="alert"`; the score strip is an ordered list labelled "Score by round"; the front line is a labelled section "Front line".
- **Reduced motion**: not checked in the code read.

## Exceptions to webui/AGENTS.md

- The "End battle" two-tap label names the object ("Tap again to end this battle"), which meets the confirm rule.
- The board is not a cards layout; it uses bordered sections with disclosures, which AGENTS.md allows for short sections. The reason is not stated in the page.
- Layout at phone widths, contrast, and the listen button were not run in a browser.
