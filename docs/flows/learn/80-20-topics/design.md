# 80/20 Topics: design

## Layout

### Desktop (1366 by 768 and wider)

- List page: capped at `max-w-4xl`. Each list is a card that shows its progress (from the source comment in `ParetoListsView.tsx`).
- New-list form: capped at `max-w-2xl`.
- Detail page: capped at `max-w-3xl`, with the coverage bar at the top and topic cards below.

### Phone

- One column. The Keep control is 44 pixels square (`size-11`).
- Shared Learn layout: at tablet and landscape widths, buttons and inputs are at least 44 pixels tall and field text is 16 pixels.

## Patterns

- **Cards:** one per list on the list page, with a progress bar.
- **Coverage bar:** one segment per topic that has a work share; kept topics are drawn as kept.
- **Topic card:** a Keep checkbox (role checkbox), the title, why it matters, key ideas, and the share of work; a card border is highlighted when kept.
- **Worked examples:** three example buttons on the new-list form.
- **Form sections:** "Your field" section with a description.
- **Confirm dialogs:** "Delete this topic list?" and "Find new topics with these details?".
- **Busy box:** names the step and says the fields are kept.

## Colour roles

- **Primary action:** Generate topics, Find more topics, Save.
- **Kept state:** the primary colour on the Keep icon and the card border.
- **AI label:** muted text "AI-generated · check before you keep".
- **Destructive:** Delete in its confirm dialog.

## Interaction rules

- The Keep control is a checkbox with an accessible name "Keep {topic}".
- Ticks are saved at once; a failed tick is undone and the message says so.
- Editing the details of a list that has topics asks for confirmation before generating new ones.
- Focus moves back to the Edit details button when the form closes (from the source comment in `ParetoListDetail.tsx`).

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Header with a progress bar on each list card.** The source comment in `ParetoListsView.tsx` says the page is an "Adopted design (design-lab, 2026-12-30)", with each card showing its progress. The reason given is that the progress of each list shows at a glance.
- **Worked examples on the empty form.** The source comment in `ParetoNewView.tsx` says the empty form opens with three worked examples; the learner can edit them. The reason is to show a real example in the empty state, as AGENTS.md asks.
- **Headline of the detail is the share of work covered.** The source comment in `ParetoListDetail.tsx` says the headline is the share of the work the ticked topics cover. The reason is the same design decision.
