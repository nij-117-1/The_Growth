# Next Topics: design

## Layout

### Desktop (1366 by 768 and wider)

- Two tabs over one content column. The tab bodies are capped at `max-w-3xl` (from `TopicsHubPage.tsx`).
- The exact position of the "Up next" card and the list rows was not verified from the source.

### Phone

- One column with the tab bar at the top.
- Shared Learn layout rule: at tablet and landscape-phone widths, buttons and inputs are at least 44 pixels tall and field text is 16 pixels (`webui/src/app/(authenticated)/learn/layout.tsx`).

## Patterns

- **Tabs:** two tabs in the shared tool-tab shell (`ToolTabsHub`), each with a one-line description.
- **Form with optional group:** the group "More options (sharper suggestions)" holds the three optional fields and the Level choice is outside it.
- **Review list:** each suggestion with an add button labelled "Add {topic} to my list"; one dismiss control for the batch.
- **List rows:** topic name and reason, with controls labelled "Mark topic {name} done", "Edit reason for {name}", and "Remove topic {name}".
- **Confirm dialogs:** "Remove this topic?" and "Clear done topics?".
- **Loading box:** a status box that names the step and says the entries are with the AI model.

## Colour roles

- **Primary action:** Suggest topics, Suggest subtopics, Add to my topic list.
- **Muted text:** the reason lines and the hints.
- **Destructive:** the remove and clear actions inside their confirm dialogs.

## Interaction rules

- Suggestions are not saved until Add is pressed.
- A topic already on the list is skipped when suggestions are kept.
- Remove and clear need a confirm dialog that names what is removed.
- Hand-off links fill a form but do not generate or save anything.
- Reset on the breakdown tab asks "Reset form and results?" first.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Two tabs on one page.** The page is a tabbed tool with two questions, using the shared tool-tab shell. AGENTS.md's one-primary-action rule still applies inside each tab. The code gives no separate reason.
- No colour, spacing, or breakpoint exception was found in the files read.
