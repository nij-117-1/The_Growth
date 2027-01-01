# Creative Exercises: design

## Layout

**Desktop (from the `xl` breakpoint, about 1280 px wide)**

- Two columns. The main column (exercise cards) takes the remaining width. The side column is a fixed 24 rem wide, holding the "Try it this week" panel.
- The header sits across the top, with the "My progress" button on the right.
- The waiting banner sits between the header and the columns.

**Below `xl` (tablets and laptops in narrow windows, and all phones)**

- One column. The exercise cards come first, then the "Try it this week" panel.
- The exercise cards are in a two-column grid from the `sm` breakpoint (about 640 px) and one column below it.

**Phone**

- Single column, cards full width. Header text wraps. The "My progress" button is full width below the header text (`h-11 w-full`) and becomes auto-width from `sm`.

**Tablet and landscape phone**

- The shared Create layout raises small controls to 44 px tall in this width range, so the text boxes and buttons stay large enough to tap and do not cause zoom on focus. See `webui/src/app/(authenticated)/create/layout.tsx`.

## Patterns

- **Card (links):** each exercise is a whole-card link with a title, an arrow on the right, the one-line description, and "about N min" with a clock icon. Used in the exercise list only.
- **List:** "Try it this week" items are bordered boxes, each with a status line at the top ("Waiting for a result" or "Done"), the idea in bold, and either the result text or the result form.
- **Form:** the add form is one text box with an "Add" button under it on phones and beside it on wider screens. The result form is the same shape.
- **Disclosure:** the "Done (N)" group is a native `details` element. It opens by default only when nothing is waiting.
- **Empty state:** a centred box with an icon, title, text, and a stack of three example buttons.
- **Banner:** one tinted box (primary colour at low strength) with a link, shown only when something is waiting.

## Colour roles

- **Primary (tinted):** the waiting banner only.
- **Muted text:** descriptions, counts, the "about N min" line, the "Done" and "Waiting" status lines' icons.
- **Destructive:** the two error notes (add and report failures).
- **Card surface:** exercise cards and list items use the card surface colour with a border.
- Theme tokens are used (no fixed colour codes in the files read for this page).

## Type and spacing

- Page title: the large bold heading style used by `PageHeader`.
- Section headings: semibold text, the same size as body text in the panel, larger in the panel's title.
- Body and helper text: small size; helper text in muted colour.
- Spacing: sections are separated by a 6-unit gap; cards in a list by a 3-unit gap; list items by a 2-unit gap.
- Touch targets: buttons and links are at least 44 px tall on phones and on tablets in the range above.

## Interaction rules

- **Destructive action:** delete uses a two-tap button. The first tap changes the label to "Tap again to delete this idea". Nothing is deleted on the first tap.
- **Progressive disclosure:** finished items sit in a collapsed group, so the waiting items are visible first.
- **Keyboard:** every button, link, and text box can be reached by keyboard and has a visible focus ring.
- **Screen readers:** the add and result error notes use the alert role. The "Added" note uses the status role.
- **Reduced motion:** card hover transitions are turned off for people who prefer reduced motion.
- **Empty state examples:** the example buttons fill the box but do not save, so the person stays in control of what is added.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

The file is marked "Adopted design (design-lab, 2026-12-30)". Its comment names these differences on purpose:

- **Exercises beside the try list on wide screens.** On phones the exercises come first. The try list is in the side column from `xl`.
- **Waiting ideas first.** The list puts items that have no result at the top, with a banner that jumps to them.
- **Example ideas in the empty list.** Tapping one fills the box.
- **"My progress" in the page header**, not as a link at the bottom.

Other points that differ from `webui/AGENTS.md`:

- The AGENTS rule "keep one primary action per view" does not fit a menu. The hub has no single primary action; every exercise card is equal. The code comment does not mention this.
- The page has no loading panel. Its buttons show "Saving…" while work runs. The AGENTS rule asks for a named loading step; the hub's work is short enough that the button label is the step name.
