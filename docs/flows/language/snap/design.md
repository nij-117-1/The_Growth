# Snap: design

This file describes how the Snap page is laid out and how it behaves. Statements come from the code in `webui/src/features/linguistic/snap/` and the shared explainer shell. Rules for the whole web UI are in `webui/AGENTS.md`. Differences from those rules are listed at the end.

## Layout on desktop

- **Frame:** the shared explainer shell (`webui/src/features/learning/explainer/components/ExplainerPageShell.tsx`). The title "Snap and Learn" sits on a title bar, with an icon button that shows the description.
- **Two columns from the large breakpoint up:** the form column is a fixed 380 pixel wide column on the left (`lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]`). The result fills the rest on the right.
- **Form column:** the language pair bar, then the two photo buttons side by side, then the preview (up to 288 pixels tall from the small breakpoint up), the hint, and the submit row. On wide screens the submit row sticks to the bottom of the form column.
- **Result column:** the example card before a run, then the result card. The result card fills the column, and its photo sits beside the kind and summary.
- **Primary action placement:** **Explain photo** is the only filled button in the form, at the bottom of the form column.

## Layout on a phone

- **One column.** The form comes first. The result is a separate view: a button labelled with the result label (`resultLabel`) opens it, and **Another photo** (`backLabel`) returns to the form.
- **Submit row:** it sticks to the bottom of the screen for the whole form height (`max-md:sticky max-md:bottom-0`), with the safe-area padding.
- **Photo buttons:** two equal columns (`grid-cols-2`), 44 pixels tall.
- **Photo preview:** up to 224 pixels tall, then up to 288 at the small breakpoint.
- **Result photo:** 80 pixels square on a phone, 112 pixels from the small breakpoint up, beside the kind and summary.
- **Key words and objects:** one column on a phone, two from the small breakpoint up.

The code was read, not run. Layout at real phone widths, at 1366 by 768, and at 1920 wide was not checked in a browser.

## Patterns and where they appear

- **Form:** the photo form with pickers, preview, hint and submit row. Shared submit row: `FormActions.tsx`.
- **Card:** the example card (`SnapExample`, dashed border) and the result card (`SnapResultView`).
- **Callout:** the "What to do" box (left accent line in the focus colour) and the readability box (muted background, alert icon).
- **List:** the line list is an ordered list with a divider between rows. Key words and objects are small grids of bordered items.
- **Disclosure:** the page description sits behind the info button in the title bar. No native `<details>` element is used on this page.
- **Busy box:** a status box above the form and over the result while a run is in progress, with **Stop waiting**.
- **Dialog, tab:** none on this page.

## Colour roles

All colours are theme tokens. No raw colour codes appear in the Snap files.

- **Primary action:** the default button style (the **Explain photo** button).
- **Secondary action:** outline buttons (**Take photo**, **Choose file**, **Stop waiting**, the phone "back" and "result" buttons).
- **Accent for the main advice:** the focus-ring colour on the left edge of "What to do".
- **Warning or unsure:** the destructive colour, used for errors and for "Not sure: part of this was hard to read."
- **Success:** the success colour on the "Copied" check and the "Saved" icon.
- **Busy and status:** the primary colour at low opacity on the busy box.
- **Muted text:** for captions, notes, readings and the "AI-generated" line.
- **Surfaces:** the card colour for result cards, the background colour for the sample sign in the example card, and the muted colour for the readability box.

## Type and spacing the code relies on

- The headline of the result (`kind`) is the largest text in the card, bold, at the extra-large size.
- Target-language text is the large size with a 2-rem line height, so it reads well for learners.
- Readings are small italic muted text. Meanings are small regular text.
- Summaries and actions are capped at 65 characters per line (`max-w-[65ch]`).
- Long text breaks inside its box (`break-words`), and cards can shrink in a flex row (`min-w-0`), so long words do not push the page sideways.
- Section headings inside the result are small and semi-bold, in the muted colour for "Line by line", "Key words" and "Things in the photo", and in the default text colour for "What to do".

## Interaction rules

- **Destructive actions:** none on this page. The only action that changes stored data is **Save word**, which adds and does not remove. It has no confirm and no undo (see exceptions).
- **Progressive disclosure:** the page description is hidden behind the info button. The line's "Do:" text and "Not sure" note appear under each line only when the model gave them.
- **Keyboard:** the two photo controls are labels styled as buttons wrapping a hidden file input. The wrapper shows a focus ring when the input has focus (`focus-within:ring-2 focus-within:ring-ring`). Copy and save buttons are buttons with text or a label. The icon-only "About" button has the label "About Snap and Learn".
- **Screen readers:** errors use `role="alert"` (photo errors and the submit error). The busy box and the readability note use `role="status"`. The "Copied" text is in a polite live region. The preview image has the alt text "The photo you chose". The result photo has the alt text "Your photo".
- **Phase switching:** the shell shows the result when a run succeeds, and stays on the form when a run fails so the error sits beside the button (`ExplainerPageShell.tsx`, around lines 237 to 263). Exactly where focus lands after each change was not tested in a browser.
- **Touch targets:** photo buttons, copy buttons and the phone "back" button are 44 pixels tall on a phone. On a larger screen, copy and save buttons drop to 32 pixels tall (`md:h-8`).
- **Reduced motion:** the spinner uses `motion-safe:animate-spin`, and the error banner uses `motion-reduce:animate-none`.
- **AI output:** labelled "AI-generated. It can misread text, so check anything important with a person." Uncertain lines are marked. **Explain photo** can be pressed again with the same photo to run the model again.

## Exceptions to the project UI rules (webui/AGENTS.md)

The file `webui/src/features/linguistic/snap/components/SnapPage.tsx` begins with an "Adopted design" comment (design-lab, dated 2026-12-30). It says the design "differs on purpose" in four ways. The comment gives no further reason.

- **Photo beside its lines:** the chosen photo stays next to the result lines, so each line can be matched to the sign it came from. The AGENTS rule for result layouts does not cover this.
- **Next-step hint:** the page names the one step still missing before **Explain photo** (`snapNextStep`).
- **Result leads with advice:** the result opens with "What to do" and offers **Copy all lines** at once.
- **Worked example in the empty state:** the example card shows a made-up station sign, labelled "Example only, not from your photo: a station sign". The AGENTS rule asks for a real example; this one is labelled as made up.

Other differences from the AGENTS rules, found by reading:

- **Regenerate** is not a separate button. The learner presses **Explain photo** again with the same photo. The AGENTS rule lists "regenerate" among success actions.
- **Correct** (editing the model's output) is not offered. The AGENTS rule asks that the user can correct AI output.
- **Save word** has no confirm and no undo. It is not destructive (it adds), so this is not a breach of the two-tap rule, but the learner cannot remove a word from this page.

These exceptions do not remove accessibility, keeping the learner's input, or honest labelling. Those parts are in place (see above and `requirements.md`).
