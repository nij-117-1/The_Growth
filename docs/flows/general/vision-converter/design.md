# Vision Converter: design

## Layout

### Desktop (1366 by 768 and wider)

- The explainer shell splits the page: the form on the left (the image, the focus presets, the instruction, and the submit row) and the result on the right.
- The result card shows the Markdown as a formatted document, with the actions in its header (**Edit**, **Copy**, **Download**, and **Share** where the browser supports it).
- The comparison disclosure sits under the AI note, above the document.

### Phone

- The form and the result are separate views. The shell's phone buttons move between them (its default names are **New query** and **View last result**).
- Touch targets are 44px (`h-11`) up to `lg`. From `lg` up they shrink to 32px (`lg:h-8`).
- In the result header, the Copy and Download buttons show icons only below `sm` (their text is screen-reader only), and each keeps a 44px square target.
- The source text area uses 16px text on phones and below `md`, so iOS does not zoom on focus.

## Patterns

- **Drop area:** a dashed file picker with an icon, a title and one line of help. Shows a small thumbnail with **Choose a different file** and **Remove selected file** once a file is chosen.
- **Preset chips:** a row of outline buttons. The pressed preset gets a primary border, tinted background, bold text and a check icon.
- **Instruction field:** one text field with a hint and a character limit (1,000).
- **Result card:** a card with a title, an action bar, a note, an optional disclosure, and the document or source.
- **Notice:** an amber box for unsaved edits (**Your edits are on this page only and are not saved.**), with `role="status"`.
- **Empty state:** icon, title, and one example sentence, centred.

## Colour roles

- **Primary action:** **Convert to Markdown** (the submit button).
- **Selected choice:** the pressed preset (primary border and tint).
- **Warning:** the unsaved-edit notice (amber border and tint). It is a warning, not an error.
- **Error:** the file error and request error text (destructive colour).
- **Muted text:** hints, the AI note, the result note.
- **Surface:** the disclosure and the image frame use a muted background and border tokens.
- No raw colour codes are used in this app's own components; the amber notice uses the amber palette in its class names (`border-amber-500/40 bg-amber-500/10`). This is an exception; see below.

## Type and spacing

- The document uses the base text size and the shared Markdown styling.
- The source text area uses a monospaced font, 16px on phones and below `md`, 14px from `lg` up.
- The form uses a gap of four units between sections. The preset chips wrap with two units of gap.

## Interaction rules

- **Destructive actions:** **Clear saved draft** and **Reset to defaults** use the two-tap pattern (the first tap changes the label to **Tap again to clear** or **Tap again to reset**).
- **Progressive disclosure:** **Compare with your image** is collapsed. The source text is only shown in **Edit**.
- **Paste:** Ctrl+V on the page takes a copied image and says **Image pasted. Press Convert to Markdown.**, so the person confirms before the model is called. Text pastes go to the field as usual.
- **Keyboard and screen readers:** the disclosure and buttons are keyboard reachable with visible focus rings. Icon-only actions have names (**Download Markdown file**, **Share Markdown**). The preset buttons use `aria-pressed`. Errors use `role="alert"`, progress uses `role="status"`.
- **Reduced motion:** the disclosure's arrow does not animate when the person prefers reduced motion.
- **AI labelling:** the form note and the result note both say the output is AI-generated. The result note asks the person to check it against the original.

## Exceptions to webui/AGENTS.md

- The code has an **Adopted design** comment (design-lab, 2026-12-30). It adds focus presets above the instruction, a **Compare with your image** panel, and the same two-page phone flow. These are intentional.
- The unsaved-edit notice uses the amber palette directly (`border-amber-500/40 bg-amber-500/10`), not a theme token. The reason is not given in the code. Not changed here.

## Open questions

- Colour contrast of the amber notice and the light and dark modes were not checked in a browser.
- Whether the Copy and Download icons stay at 44px on a phone was read from the classes only.
