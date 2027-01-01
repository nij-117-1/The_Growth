# Markdown Viewer: design

## Layout

### Desktop (1366 by 768 and wider)

- The page is capped at the widest content width (`max-w-7xl`), centred, with two equal columns below the header: **Editor** on the left and **Preview** on the right.
- The header has the title and description on the left and the toolbar (**Open file**, **Download**, **Copy**, **Sample**, **Clear**) on the right, in one row.
- Both panels are 65% of the viewport height (`lg:h-[65dvh]`), so the editor and preview end at the same line.
- The heading of each panel (**Editor** and **Preview**) shows from `lg` up. Beside the Preview heading is the **Sections** control.

### Phone and tablet (below `lg`)

- One panel at a time. A two-tab switch (**Editor** / **Preview**) fills most of the row, with the **Open** button and a menu button (three dots) beside it.
- The menu holds **Copy**, **Download**, **Sample** and **Clear**. **Clear** is at the bottom, after a separator, in the destructive style.
- Each panel is 55% of the viewport height (`h-[55dvh]`).
- Touch targets: tabs are 44px (`h-11`); buttons use the shared button's touch size; the **Sections** item rows are 44px tall below `lg`.
- The editor text is 16px below `lg`, so iOS does not zoom when a person types.

## Patterns

- **Toolbar row:** text buttons with icons. **Open file**, **Download** and **Copy** are outline buttons; **Sample** and **Clear** are ghost buttons. **Clear** uses the destructive colour.
- **Segmented tabs:** the phone view switch (`role="tablist"`).
- **Popover list:** **Sections**, a `details` disclosure with a list that opens on top of the preview (it does not push content down).
- **Status line:** the word and character count, with the save status, in the editor's heading row.
- **Dialog:** an alert dialog for replacing or clearing the text.
- **Empty hint:** a short sentence with a small example block and one button.

## Colour roles

- **Primary action:** the dialog's confirm button (**Replace** or **Clear** in the destructive style).
- **Destructive action:** **Clear** in the toolbar and menu; the **Clear** confirm.
- **Error:** **Not saved in this browser** (destructive text).
- **Muted text:** the count, the save status when saved, the empty hint, and the Sections count.
- **Surfaces:** the preview uses the page background and a light border; the Sections list uses the popover colours.
- No raw colour codes are used in this page's own classes.

## Type and spacing

- The editor is monospaced, 14px from `lg` up and 16px below.
- The preview uses the base text size of the shared Markdown styling. The page's top-level heading is shown as a second-level heading in the preview (so the page keeps one `h1`).
- Sections list indents each heading level by a fixed step (six steps, from `pl-2` to `pl-16`).

## Interaction rules

- **Replacing or clearing the text** asks first when there is text to lose (the sample text does not count). The dialog names the loss: **Your current text will be removed. Download or copy it first if you want to keep it.**
- **Destructive action confirm:** the dialog's **Clear** button is destructive-styled. The two-tap pattern is not used here; the dialog is the confirm.
- **Save feedback:** the save status is on screen at all times, not only as a toast.
- **Keyboard and screen readers:** the tabs, menu and list items are keyboard reachable; focus rings are visible. Icon-only controls have names (**Open file**, **More document actions**). The preview region is focusable and labelled **Preview**. Errors and status use live regions where the page uses them (the loading line uses `role="status"`).
- **Reduced motion:** the Sections arrow stops transitioning when the person prefers reduced motion.
- **Light and dark:** theme tokens only.

## Exceptions to webui/AGENTS.md

- The code has an **Adopted design** comment (design-lab, 2026-12-30). It adds a **Sections** list in the preview heading row (which opens as a popover so the two columns stay level), a visible save status beside the word count instead of only a toast, and phone buttons that use the button's built-in 44px size. These differences are intentional.
- **Clear** and **Replace** use a confirm dialog, not the two-tap pattern. The dialog names the action (for example **Clear the document?**) but not the object by name, which the house rule on destructive actions asks for. Noted for review; not changed here.

## Open questions

- Colour contrast in dark mode and the phone tab layout were not checked in a browser.
- The desktop toolbar and the phone menu produce the same actions; whether they stay in sync after a change was read from the code.
