# Extempore: design

## Layout

- Desktop: the page wrapper is capped at the `max-w-6xl` width class (`page.tsx`). The tab bar sits on top of the tab panel.
- Phone: one column. The phone layout of the practice steps was not read.
- Not run in a browser at any width (see open questions in README.md).

## Patterns

- Tab: the two tabs "Practise" and "My stories". Uses the ARIA tab pattern (tablist, tab, tabpanel) with `aria-selected` and `aria-controls`.
- Form: the story form (four labelled text parts with hints and examples).
- List: the story list with delete and "Practise" actions.
- Comparison card: the self and AI scores for each criterion, in a list of criteria.
- Confirm or undo: how deleting a story is confirmed was not read in `StoryBank.tsx`; see open questions.

## Colour roles

- Selected tab: the foreground text colour, with a primary-colour underline.
- Unselected tab: muted text, which changes to foreground on hover.
- Count beside "My stories": muted text.
- Colours are theme tokens in the code.

## Type and spacing

- Tabs: each tab is at least 44 pixels tall.
- Tab bar: a bottom border, with the tab underline on the selected tab.

## Interaction rules

- Both tabs stay mounted. Hidden tabs use the `hidden` attribute, so a take in progress is not lost when the person switches tabs.
- Keyboard: tabs are buttons with a visible focus ring.
- Progressive disclosure: the story form is on the "My stories" tab only.
- AI output: the rating is labelled as AI in the comparison, and the self-rating is kept separate.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The file marks an adopted design (design-lab, dated 2026-12-30). The reason given in the code: setup is one step with time and thinking time folded into a summary; a progress line shows the person's average beside the AI's; an empty takes list shows tappable real examples.
