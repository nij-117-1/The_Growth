# Adaptive Tutor: design

## Layout

Desktop (from `md`):

- The lesson page uses the shared explainer shell: the form on one side and the result on the other, in a wide centred column.
- The version bar sits above the lesson card.
- The lesson card has the question at the top, then the explanation, the memory hook box, and the "Your turn" box at the bottom.
- "Ask a new question" appears beside "I get it" on desktop (from `lg`) only.

Phone (below `md`):

- The form and the result are separate views. A button returns from the result to the form ("Ask a new question"). The shell's "View last result" button opens the result again.
- The reply box and its buttons stack to full width (the quick replies and "Check my answer" are 44 pixels tall).
- Prompt Templates: a two-button switch at the top ("Saved (n)" and "Edit template" or "New template") chooses between the list and the editor. The list and the editor are not shown together.

Tablet and landscape phone (`md` to `lg`): the shared controls keep touch size and 16 pixel field text from `learning/layout.tsx`.

## Patterns and where they appear

- Form with sections: "Your question", "About you", and the "More options" group (collapsed by default).
- Card with headed sections: the lesson card, with "Memory hook" (muted box) and "Your turn" (primary-tinted box).
- Version bar: a compact control row with arrows, a counter and icon buttons, used only for lessons.
- Example buttons: the empty state shows three outlined buttons that fill the question.
- Dropdown with groups: the persona list ("Built-in", "Saved templates").
- Two-button switch: the phone switch on the templates page.
- List rows: the saved templates, each with Edit, Duplicate and Delete.
- Editor card: name, content, and a save button that changes with the state ("Create template", "Save changes", "Rename and save").

## Colour roles

- Primary action: "Explain it to me", "Check my answer", "Create template", "Save changes".
- Secondary action: the quick replies, "I get it" and the template row buttons (outlined or ghost).
- Muted text: hints, the AI footer, counts and the "Saved …" line.
- Warning or error: the red alert boxes for failures, "Delete" in the delete actions.
- Success: the "Understood. Saved with your responses." line (with a check icon), and the green success text on the templates page.
- Surface tints: "Memory hook" uses the muted surface. "Your turn" uses a light primary tint and a primary border.

The code uses theme tokens (for example `bg-muted/50`, `border-primary/40`, `text-muted-foreground`). No raw colours were read in these files. The green success text uses `text-success`, a named token.

## Type and spacing rules the code relies on

- Lesson question: base size, semibold, breaks long words.
- Section headings in cards: small, semibold, with an icon.
- Explanation text: prose layout with Markdown and maths support (`MarkdownContent` with `layout="prose"`).
- Field text on touch sizes: 16 pixels (see the layout rule).
- The templates editor is capped at 20000 characters; the reply box at 2000.

## Interaction rules

- Destructive actions:
  - Deleting a version uses a browser confirm that names the version number and total ("Delete version {n} of {total}? This cannot be undone.").
  - Resetting the history uses a browser confirm with the number of saved responses.
  - Deleting a template uses a browser confirm that says it is removed for everyone.
  - Replacing a template that exists uses a confirm with the name.
  - Leaving the editor with unsaved changes uses a confirm ("Discard your unsaved changes?").
  - "I get it" is not destructive; it is local and can be seen on the page.
- Progressive disclosure: the optional fields are in "More options", collapsed by default. On phones the page description has a "Read more" / "Show less" toggle (shared explainer shell).
- Draft safety: the form draft is kept as the person types. "Draft options" offers "Reset to defaults" and "Clear saved draft" behind a second tap ("Tap again to reset", "Tap again to clear").
- AI labelling: every lesson card ends with "AI-generated. …", and the form has a note that the question and settings are sent to the AI model. This meets the project rule in `webui/AGENTS.md` (label output as AI-generated; say what data goes to the model).
- Keyboard: Ctrl or Cmd with Enter runs the form and the reply box (as the hint says). Focus moves to the question box on "Ask a new question". "Stop waiting" moves focus to its notice.
- Screen readers: the version bar has labels on its arrows and buttons; the reply box has a label; the status line "Understood. Saved with your responses." uses `role="status"`; errors use `role="alert"`.
- Reduced motion: not checked in these files.

## Exceptions to the project UI rules (webui/AGENTS.md)

The page is marked as an adopted design in its code:

- The lesson closes with "I get it" (saved locally, no model call) and then "Ask a new question". The empty state offers example questions that fill the box. The version bar counts understood lessons. The code header gives this reason: the lesson form and result follow the TutorPage design; the session list stays shared and is not changed.
- The rules in `AGENTS.md` ask for one primary action per view. The lesson view has "Explain it to me" as the primary action, but the reply box adds "Check my answer" as a second primary-looking button. This was not marked as an exception in the code.
- The templates page uses browser confirms rather than the two-tap pattern in `DraftStatus`. The rule says a confirm that names the object or an undo is enough. The confirms name the object. No exception is needed, but the choice differs from the two-tap house style.
- "Explain simpler", "Give an example" and "Go deeper" are quick replies. They are not separate AI features.
