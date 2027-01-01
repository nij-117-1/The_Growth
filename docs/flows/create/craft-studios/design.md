# Craft Studios: design

The files `webui/src/app/(authenticated)/create/studio/page.tsx` and `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx` are marked "Adopted design (design-lab, 2026-12-30)". The differences from the project UI rules are listed at the end.

## Layout

**Index, desktop**

- One column in a capped width of 72 rem (`max-w-6xl`). The any-field box sits first, as a plain card; then the "Studios" section with the cards.
- The cards are in three columns from `lg`, two from `sm`, and one on phones.

**Studio page, desktop (from `lg`, about 64 rem)**

- Two columns: the main column (today's drill or the Music steps, then the studio's own tools) and a side column (the five common tools, then related tools). The side column is 1 part of 3 and the main column 2 parts.
- The header and the back link sit across the top.

**Studio page, phone and tablet**

- One column. The main column comes first, then the side column, with the common tools above the related tools.
- The common tool rows and the related rows stack with a small gap.

**Tablet and landscape phone**

- The shared Create layout raises text boxes, selects, and buttons to 44 px tall, and text to 16 px, in this width range. See `webui/src/app/(authenticated)/create/layout.tsx`.

## Patterns

- **Card (links):** studio cards and studio tool cards. Each is a whole-card link with a title and arrow, the blurb, an optional "Try today" example, and an optional "about N min".
- **Row (links):** common tools and related tools. Compact one-line-each rows with the title and blurb on the left and minutes on the right.
- **Hero card:** today's drill card with one main button ("Start today's drill"). Tinted with the primary colour at low strength.
- **Form:** the any-field box: one text box and one button (on the index), or only the text box (on the any page).
- **Steps list:** Music's three steps, each a bordered row with a title, detail text, and an "Open" link, plus the "I did it" button where it applies.
- **Dialog:** none.
- **Tab:** none.

## Colour roles

- **Primary action:** "Start today's drill" (filled); "Show my tools" (filled).
- **Primary tint:** the today's-drill card (border and background at low strength).
- **Secondary action:** "I did it" (ghost style).
- **Muted text:** blurbs, minutes, source lines, and the AI note in the header.
- **Error:** the field error text (destructive colour).
- **Done step:** a tick mark before the week title; no colour change.

## Type and spacing

- The studio name is the page heading (large, bold). The index title is the same size.
- Section headings ("Studios", "<studio> tools", "Also for any craft", "Elsewhere in the app") are semibold at the large-text size.
- Card titles are semibold; blurbs are small and muted.
- Spacing: 6 units between the major blocks; 3 units between cards in a grid; 2 units between rows.

## Interaction rules

- **No destructive actions** on these pages.
- **Progressive disclosure:** the drill's details and the studio's tools are on the page, not behind a menu, because they are the main task. The Music steps are one card, not separate pages.
- **Keyboard:** each card and row is a link with a visible focus ring; the "← All studios" link is at least 44 px tall on phones.
- **Screen readers:** the side-column lists have labels ("Also for any craft" and "Elsewhere in the app"); the Music "Open" links have labels naming the step ("Open Ear").
- **Reduced motion:** the card hover is a colour-only change with no movement, so it does not need a reduced-motion override. No other animation is on these pages.
- **AI labels:** "AI feedback on what you write can be wrong." under today's drill; "AI-made tasks and feedback can be wrong" in the header text.
- **Sample content:** the drill shown on a card is a real drill from the list, picked for the day; the same drill is shown on the card and on the studio page.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

The two files' comments list these differences, on purpose:

- **Index:** each studio card shows a real task for today ("Try today"), not only a short description. The any-field box is a plain card, not a heavy frame, so the studios are read first.
- **Studio page:** one "Today's drill" button at the top instead of a list of equal cards. The five common tools and the links elsewhere are compact rows in a side column on desktop, stacked on phones. The studio's own tools stay as cards.

Other points:

- The rules ask for one primary action per view. The studio page has one filled button for today's drill, and the tools are links of equal weight, which is a menu, so there is no single primary action for the tools.
- The Music page replaces the drill card with the week's steps. The rules do not cover this, and the file does not mention it.
