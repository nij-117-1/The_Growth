# Maps & Skills: design

## Layout

Desktop (from `md`):

- Hub: a titled header (the title and the active tab's description on the left, the tab switch on the right). The content sits in a centred column up to 5xl wide. There is no sticky tab bar.
- Map list: cards in a grid of the map's own cards (the column count was not read).
- Map editor: a full-width workspace (up to 100rem wide). The canvas or outline fills the middle; the side panel sits to the right and can be shown or hidden ("Show the side panel", "Hide the side panel").
- Skill tree detail: two columns, from the features' design note: the progress panel stays in view on the left and scrolls inside itself; the level guide is on the right. The current level is marked "You are here".

Phone (below `md`):

- Hub: the tab header and switch are the shared header. The phone layout was not run in a browser, so its stacking is not described here.
- Map editor: the side panel opens as a sheet (the point panel uses the shared sheet component). The overview is a sheet ("Map overview"). The map actions are a sheet ("Map actions"). The view switch ("map" and "outline") is a two-button group, with buttons at least 44 pixels tall on phones (`max-md:min-h-11`).
- Point tabs: the four tabs (Tutor, Subpoints, My notes, Manage) form a scrolling tab list.
- Skill tree detail: one column, the progress panel first.

Tablet and landscape phone (`md` to `lg`): the shared controls keep touch size and 16 pixel field text (`learning/layout.tsx`).

## Patterns and where they appear

- Tabs with a title header: the hub (Knowledge Maps, Skill Trees).
- Cards with progress bars: map cards and skill tree cards.
- Canvas and outline: the two views of one map.
- Side panel with tabs: the point panel (Tutor, Subpoints, My notes, Manage) on desktop, and a sheet on phones.
- Sheet: the overview and the map actions.
- Chips: the point-type choices in the Subpoints tab (rounded, outlined; the chosen one is filled in primary tint).
- Toolbar: the find box, the view switch, expand and collapse, tidy, and overview in the editor.
- Disclosure: "When to use a map", "Break this down into subpoints", the notes, and the reference text.
- Inline notices: a line per action, with the server's message (`Notice`).
- Dialogs: confirmations for deleting a map, a tree, a point, and for replacing a map's content.
- Selection: several points selected on the canvas open the selection panel.

## Colour roles

- Primary action: "New map", "Save and add branches", "Generate Skill Tree", "Summarise this branch", "Break down".
- Secondary action: "Show only this branch", "Import here", "Copy branch", "Download", "Move", "Merge" (outlined).
- Destructive: the delete buttons in the dialogs (destructive variant) and "Delete this branch" (ghost, with a destructive icon).
- Muted text: hints, counters, the progress labels, the "Nothing written yet" line.
- Warning or error: the conflict and failed-save notices (red alert boxes), and the notices under each tab.
- Success: "Imported as a new branch." and "Map deleted." style toasts (success toast).
- Point types use a colour per kind (`kinds.tsx`); the type chooser says "Type (sets the colour)".
- Surface tints: a chosen chip uses a light primary tint and border; a selected proposal uses a light primary tint.

The code uses theme tokens (for example `bg-muted`, `border-primary/40`, `text-muted-foreground`). No raw colours were read in these files.

## Type and spacing rules the code relies on

- Page header: the title and the tab description in the shared header style.
- Point title: semibold on the canvas; in the outline it is the list item text.
- Tab description: one line under the title.
- Markdown in notes, reference text and summaries (`NodeMarkdown`).
- Field text on touch sizes: 16 pixels.
- Character counters on notes ("{n} of 20000 characters") and on the progress note.

## Interaction rules

- Destructive actions:
  - Deleting a map asks first, with the words "The map, every point in it, and its chats are removed. This cannot be undone."
  - Deleting a skill tree asks first, with "Removes the tree, its levels, and your progress on it. This cannot be undone."
  - Removing a point or a branch asks first when it has children; move, merge, prune and delete (a point) can be undone for a few seconds.
  - Replacing a skill tree's levels asks first (the regenerate dialog).
  - Pruning removes only untouched AI suggestions, and the button names how many.
- Progressive disclosure: the "When to use a map" note is folded; the breakdown options are in a disclosure that is open when there are no branches yet or when suggestions are showing (`BranchesTab.tsx`).
- Knowledge only: the map's kinds and the prompts never produce tasks, projects, quizzes or to-dos. The "Not yet explored" mark shows which points are suggestions.
- Keyboard: Ctrl or Cmd with Enter sends the "Save and add branches" text; Enter sends the tutor question and Shift+Enter starts a new line. Escape closes dialogs and the side sheet.
- Screen readers: the tutor log is `role="log"` and labelled "Tutor chat". The tab list is labelled "Point panel sections". The map cards' progress is a labelled image. Status lines use `role="status"`; errors use `role="alert"`.
- Reduced motion: the canvas pan and zoom effects are not checked in these files.
- AI labelling: the overview says what is sent to the model. Each suggestion is kept apart from the person's notes and marked "(AI suggestion)" in the text sent to the model.

## Exceptions to the project UI rules (webui/AGENTS.md)

The hub page is marked as an adopted design in its code:

- The page uses the shared titled tab header (title and the active tab's description on the left, the switcher on the right) instead of a sticky tab bar, because the sticky bar covered the description on desktop.
- Map cards show progress (yours and to explore).
- The empty state shows a worked example with three steps.

The skill tree detail and create pages are marked as adopted designs too:

- On the detail page, the next skill can be marked done in one tap from "Next up". The progress panel stays in view. The reason given in the code is to keep the next step one tap away.
- On the create page, the sent-data note sits under the Generate button rather than in a side panel, and the loading and saving states name what is happening.

Checked against `webui/AGENTS.md`: the rule "label output as AI-generated" is met for suggestions and the overview note. The rule "say what data goes to the model" is met by the overview note and the create page note.
