# Project Recommender: design

## Layout

**Desktop (1366 by 768 and wider).** The page header sits at the top, then a progress summary (My Projects), then the tab bar. On Generate, the form sits in a narrow sticky column on the left and the ideas fill the right. On My Projects, the view switch and the search, status and sort controls run across the top; cards show one at a time, or the list shows pages of ten.

**Phone.** One column. The form on Generate comes first, with "See the ideas below" linking down to the ideas. On My Projects the card controls (previous and next) stick to the bottom of the screen. The view switch and filters are full width.

## Patterns and where they appear

- **Tab bar**: the three tabs at the top of the page, linked to `?tool=`.
- **Progress bar with counts**: the My Projects summary.
- **Idea card**: each generated idea, with its save, copy and "Not for me" buttons and a folded list of its parts.
- **Saved project card**: one card per project, with the status, the edit form, the lists and the comments.
- **List with pages**: the list view, ten per page.
- **Side sheet**: the details of one listed project.
- **Dialog**: the confirmation for replacing unsaved ideas.
- **Undo notice**: a short bar with "Undo" after a delete.
- **Example buttons**: on the empty Generate tab.

## Colour roles

- Primary action: "Generate projects", "Save changes", "Save project".
- Progress: the bar fill.
- Destructive: the armed delete text and the replace button in the dialog.
- Error: the alert lines.
- Muted text: counts, the privacy note, the list labels.
- Surface: cards and notices use the card surface and the muted surface.

Raw colour values are not used in this app's own code.

## Type and spacing

- Page title large and bold; card titles semibold.
- Field text is 16 pixels on tablets and phones so the field does not zoom on focus.
- Buttons, status selects and folded summaries are at least 44 pixels tall on phones and tablets.
- Long titles break onto more lines; nothing is cut off.

## Interaction rules

- Destructive actions: delete is two taps and names the project; it can be undone for about eight seconds. Replacing unsaved ideas asks first in a dialog that names how many will go.
- Progressive disclosure: custom instructions, the edit form, the reasons for "Not for me", the accordion of parts, and the list of comments are folded or shown on demand.
- Keyboard and screen reader: the status select, the search and the view switch are labelled; the progress bar has a text value; the error line scrolls into view when it appears; the carousel has a label that says to use the arrow keys.
- Arrow keys move between cards when focus is not in a field.
- Reduced motion: scrolling to new ideas and the progress bar animation respect reduced motion.
- Unsaved ideas stay on screen across a reload, so a reload does not lose them.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The My Projects, Generate and result views carry an "Adopted design" note (design-lab, 2026-12-30). Its stated differences:
  - My Projects opens with a progress bar and a "Next up" line.
  - The Generate empty state offers topics to tap.
  - Saving an idea links to My Projects.
- Deleting a saved project is a two-tap action whose hint names the project, and it can be undone for about eight seconds. This uses both options of the house rule.
- The Blueprint tab hides its page heading visually and keeps it for screen readers, because the tab label already names the tool. The code says so.
