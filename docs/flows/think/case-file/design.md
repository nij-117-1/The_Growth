# Case File: design

## Layout

Desktop
- Two columns from the large breakpoint: the scraps list on the left (with the case title and its label) and the claim panel on the right. The claim panel is sticky at the top of the window while the scraps are read.
- The set-up row sits above the two columns; "Earlier cases" sits below them.
- The start card is a single narrow column when no case is open.

Phone and tablet
- The claim panel moves above the scraps on small screens (the scraps list is ordered after it below the large breakpoint).
- The verdict choices stack in one column on phones and become three columns from the small breakpoint.
- Buttons are at least 44 pixels tall on phones (`min-h-11`).

## Patterns

- **Choice group** (`Choice`): "Theme" and "Level" are labelled groups of buttons.
- **Verdict choice** (`VerdictChoice`): three options with the meaning of each shown beside it, so the learner does not have to guess what "Likely" means.
- **Scrap list**: each scrap is a toggle button with `aria-pressed`. A pinned scrap has a primary border and a pin icon. After checking, the proof scraps get a thicker primary border and a "Key evidence" label.
- **Progress strip** (`ClaimStrip`): one chip per claim showing "Clean", "Missed", "Current", or "To come".
- **Claim card** (sticky on desktop): the case and claim numbers, the claim text, the verdict choice, the pins line, the check button, and the outcome.
- **Collapsed list**: "Earlier cases in this session" is a native details element.
- **Two-tap button**: "New case" when a case is in progress ("Tap again to drop this case").

Where each appears
- Verdict choice and pins: claim card only.
- Progress strip: above the claim card.
- Key evidence marks: scrap list, after checking.

## Colour roles

- **Primary action**: the filled primary button ("Check my deduction", "Next claim", "Try the sample case").
- **Pinned scrap**: primary border with a light primary background.
- **Key evidence**: a thicker primary border and primary text label.
- **Muted text**: the sample and AI labels, the hints, and the pins line.
- **Error**: the destructive text colour in a role "alert" box.
- **Clean chip and missed chip**: the chip states use the theme's text and muted colours; the colours were not checked in detail.

## Type and spacing

- Heading: 20px on phones, 24px from the small breakpoint, bold.
- Field text: 16px on touch sizes (the Think layout sets this).
- Scrap text: 14px.
- Spacing: 4 units between the two columns; 2 units inside a scrap list.

## Interaction rules

- **Confirm or undo**: "New case" needs a second tap when a case is in progress. "Check my deduction" cannot be undone. Pins can be changed until the claim is checked; after checking they are locked (the scrap buttons are disabled with `aria-disabled`).
- **Stepwise disclosure**: the answer key appears only after checking, so the learner cannot see it first.
- **Keyboard and screen readers**: each scrap is a toggle button with `aria-pressed`; the verdict group is labelled "How sure can you be?"; the check button has an `aria-describedby` hint when it is disabled; the outcome line uses `role="status"`; errors use `role="alert"`.
- **Reduced motion**: not checked.

## Exceptions to webui/AGENTS.md

- The claim card is sticky on desktop. This supports reading the scraps while the claim stays visible; it is not a rule exception.
- Layout at phone widths, contrast, and the pins on touch devices were not run in a browser.
