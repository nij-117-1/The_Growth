# Observation Trainer: design

The page carries an "Adopted design" comment (design-lab, 2026-12-30). Where it differs from the project UI rules in `webui/AGENTS.md`, the differences are listed under "Exceptions" below.

## Layout

Desktop (wide window, about 1366 pixels and up)
- Two columns inside a capped width (about 7xl). The picture is on the left and sticks to the top while the learner writes. The work column (mode choice, status, notes, result, or chat) is on the right.
- The split is a two-column grid from the large breakpoint: the left column is a little wider than the right.

Phone and tablet
- Below the large breakpoint the picture comes first. In portrait it is pinned at the top while the notes are written, capped at 28 percent of the screen height. In landscape it sits beside the notes from the small breakpoint up.
- While a timed look counts down, the picture is not pinned, so the full size shows.
- When a score or chat is running, the page scrolls the work area into view on phones.
- On phones the "Next image" and "Edit my report" buttons are pinned to the bottom of the screen, above the safe area, so the next step stays within thumb reach.

## Patterns

- **Choice row** (`Choices.tsx`): "Training mode", "Look time", and the common scenarios. Each is a group of buttons with a group name. Used in the mode row, the look row, and the scenario disclosure.
- **Disclosure** (native `details`): "Training for: {scenario}" holds the scenario, the focus, and the kind-of-image fields. It opens by itself when a setup field has an error. Also "Full assessment" and "What is actually in the image" in the result.
- **Form** (`FormActions` with the submit button and a short AI note above it): the note sits next to the submit button so the person sees it before sending.
- **Card-like boxes**: the result sections and the blind-spot box use a bordered box with padding and the theme border colour.
- **Image picker**: upload, random, and search are shown in one panel. The search panel sits under the text "Search the web for an image" in the same picker.
- **Lightbox** (`ImageLightbox.tsx`): a dialog with a title and description for screen readers, opened by "View image full size". Has a Magnify / Fit to screen toggle.
- **Chat log** (`CoachPanel.tsx`): an ordered list with `role="log"` and `aria-live="polite"`, so new messages are read out.

Where each appears
- Mode row, look row, setup disclosure, notes field, and submit row: the form (score mode). Mode row and chat panel: coach mode.
- Picture area: both modes. Lightbox: picture tap or keyboard.
- Result, blind spots, second-look list: after a score.

## Colour roles

These are the theme roles the code uses. No raw colour codes are written in this page.

- **Primary action**: the filled primary button (submit, "Next image", "Start coaching chat").
- **Working status**: a box with a primary-tinted border and a light primary background, with a spinner (the busy box).
- **Tip**: the "Focus for this round" box uses the same primary-tinted style.
- **Error**: the destructive text colour, in a paragraph with role "alert".
- **Muted text**: captions, counters, the AI estimate note, and the credit line.
- **Notice**: the offline notice uses the muted background and border.

## Type and spacing

- Title: about 20px on phones, 24px from the small breakpoint, bold.
- Field text: at least 16px on touch sizes, so that iOS does not zoom on focus (the note under the Think layout sets this).
- Buttons and the choice items are at least 44px tall on phones (the page uses `min-h-11`), and drop to 32px or 36px from the small breakpoint.
- Spacing steps: 2, 3, and 4 units between groups; 4 units between the two columns on large screens.

## Interaction rules

- **Confirm or undo**: "Clear" in the draft bar asks for a second tap. "End chat" asks for a second tap and names what will be deleted ("Tap again to end and delete this chat"). Changing the picture is not confirmed; it drops any running request first.
- **Progressive disclosure**: the scenario setup is folded under one summary line; the full assessment and the image description are collapsed unless no missed details were revealed.
- **Keyboard**: every choice, lens, and button is reachable by keyboard. Ctrl or ⌘ + Enter sends a coach message (the notes box is a normal form field). A lens button returns focus to the notes field and places the cursor at the end of the new lens line.
- **Screen readers**: status text uses `role="status"`; errors use `role="alert"`; the image alt text is "Image to observe" or "Image being coached"; the second-look groups are labelled with the detail number.
- **Reduced motion**: the spinner uses `motion-safe:animate-spin`, so it does not spin when motion is reduced. Other motion was not checked.

## Exceptions to webui/AGENTS.md

- The adopted design puts the round settings in one folded row, and stores missed details as covered until the learner looks again (this is in the page comment). These follow the design-lab exception in AGENTS.md.
- The page does not use the cards layout for the report; it uses bordered boxes and disclosures. The reason given in the page comment is that the notes are written through scan-lens buttons.
- Layout at phone widths, contrast in light and dark mode, and the lightbox focus trap were not run in a browser. This is from code reading only.
