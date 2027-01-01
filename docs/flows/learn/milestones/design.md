# Milestones & Portfolio: design

## Layout

### Desktop (1366 by 768 and wider)

- The page is one column with the header and its progress bar, then the tabs.
- The ladder is a list of milestone cards; the suggestion panel opens above the list.
- The dialog for adding and editing is centred over the page.

### Phone

- One column. The tabs are at least 44 pixels tall on phones (the tab trigger uses `min-h-11` below the medium breakpoint).
- Shared Learn layout rule: at tablet and landscape widths, buttons and inputs are at least 44 pixels tall and field text is 16 pixels (`webui/src/app/(authenticated)/learn/layout.tsx`).
- The portfolio has a print stylesheet that shows only the portfolio (`PortfolioView.tsx`).

## Patterns

- **Progress bar:** the share of achieved milestones, labelled "Milestones achieved".
- **Tabs:** Milestones and Portfolio, each with a count.
- **Milestone card:** title, skill, criterion, status label, a "Next up" label on the next one, and actions.
- **Ladder:** ordered list, lowest first.
- **Dialog:** the add and edit form; the skill tree link is optional.
- **Evidence list:** notes, links, and reflections, each with a kind label.
- **Suggestion panel:** a topic field, an optional skill tree, suggestions with a tick and a reason, and an AI label.
- **Confirm step:** Delete milestone and Remove evidence each ask first (confirm label text names the action).
- **Portfolio page:** a dated list of achieved milestones with their evidence, in a printable layout.

## Colour roles

- **Primary action:** Save milestone, Suggest with AI, Mark achieved.
- **Progress:** the progress bar's fill.
- **Next up:** the label on the next milestone.
- **Muted text:** the AI label, hints, and the empty-state text.
- **Destructive:** Delete milestone and Remove evidence in their confirm dialogs.

## Interaction rules

- Suggestions are not saved until the learner ticks them and saves.
- Delete and Remove need a confirm that names the action.
- Suggest again replaces the list below it; the text says so.
- The AI's verification methods are limited to self-check, test, or portfolio; "Coach sign-off" is kept only for older records (from `types.ts`).
- Physical subjects get a safety note; the note says the app cannot confirm that the form is safe.

## Exceptions to the project UI rules (webui/AGENTS.md)

- No layout exception was recorded in the code read for this page.
- **Coach sign-off is not offered for new milestones.** `types.ts` says the learner trains without a coach, and the AI may not choose "coach". This is a product decision recorded in the code, not a UI rule exception.
