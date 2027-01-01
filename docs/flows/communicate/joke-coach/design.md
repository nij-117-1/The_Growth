# Joke Coach: design

## Layout on desktop

- The page is capped at about 80rem (`max-w-7xl`), with a heading and one introduction line above the tabs.
- The tab list is fitted to its content from `sm` up and full width on phones.
- On the Work on a joke tab, the form and the result sit one above the other in the page's capped width. The review is read top to bottom: the score and version chain first, then the stronger version, then the sections.
- The primary action is "Review my joke" (primary fill). Result actions ("Use this version", "Save joke", "Practice telling it") sit under the stronger version, with "Use this version" first.

## Layout on a phone

- The tabs span the full width. Each tab trigger is at least 44px high below the `lg` breakpoint (`min-h-11 lg:min-h-8`).
- The joke box uses 16px text on touch sizes (from the Communicate layout), so the phone does not zoom on focus.
- Disclosures keep the optional fields ("Who and where", "Level and focus", "No joke yet?") closed by default, so the first screen shows the joke box and the main button.
- Result sections stack. The stronger version card comes before the long review, so the most useful text is first.

## Patterns and where each appears

- **Tabs** (`Tabs`, `TabsList`, `TabsTrigger`): the page's three views.
- **Disclosure** (native `<details>` through the shared `Disclosure`): "No joke yet? Get one to start from", "Who and where (optional)", "Level and focus (optional)".
- **Result card** with a highlighted border and light fill: "Stronger version" on the Work on a joke tab (`border-primary/30 bg-primary/5`).
- **Review body** as Markdown cards (`MarkdownContent` with `layout="cards"`): each review section is a card.
- **Empty state** (`EmptyState` with an icon and a short list of steps): Work on a joke and Practice, with no example review.
- **Empty result** (`EmptyResult`) for the Saved tab and the Practice tab.
- **Score trail** as text ("Score by version: 5.5 → 6.8"), not as a chart.
- **Two-step delete** (the first press changes the button to "Confirm delete", and "Cancel" appears): the Saved tab. This is the house two-tap pattern.
- **Live regions**: "Writing a joke.", "Reading your joke.", "Review ready.", and the copy notice "Copied to clipboard".

## Colour roles

- **Primary action**: the main button of each section, such as "Review my joke" and "Start practice session". Button variants were not checked one by one.
- **Secondary action**: "Use this version", "Try an example", "Undo: bring back my text" (outline, as the code sets `variant="outline"` on "Try an example" and "Undo").
- **Ghost action**: "Practice telling it" and "Stop waiting" (ghost).
- **Destructive**: "Confirm delete" (destructive fill, as the code sets `variant="destructive"` when it is armed).
- **AI label**: the two AI notice lines, in extra-small muted text, shown beside each result.
- **Highlight**: the stronger version card uses the primary colour at low opacity for its border and background.
- **Muted text**: descriptions, notices, and the score captions.

## Type and spacing the code relies on

- Page heading: `text-xl` on phones, `text-2xl` from `sm`.
- The score: `text-3xl`, bold, with tabular figures. The "/10" suffix is smaller and muted.
- Body: `text-sm`. The stronger version is `text-base`.
- Spacing: `space-y-4` between the main blocks, `pt-4` between the tab list and the content.

## Interaction rules

- **Destructive action**: deleting a saved joke is two-step, and the button names the joke (its aria-label is `Delete: "<start of joke>"`).
- **Replacing the box**: "Try an example", a written joke, and "Use this version" all replace the text, and "Undo: bring back my text" brings the earlier text back. This is the undo for replacing text.
- **Starting a new practice session** when one exists asks first. The choices are "Start a new session" and "Keep current session".
- **Progressive disclosure**: the optional fields are closed until opened.
- **Keyboard**: the attempt box takes Ctrl+Enter to submit ("Ctrl+Enter submits."). After a result arrives, the shared layout scrolls it into view.
- **Reduced motion**: the scroll to the result uses `behavior: reduceMotion ? "auto" : "smooth"`, so reduced motion turns off the smooth scroll. The spinner uses `motion-safe:animate-spin`.
- **Stop waiting**: every slow call has a stop control. The server call keeps running; the copy says "The AI may still finish, but its result will not be shown."

## Exceptions to the project UI rules (webui/AGENTS.md)

The page header comment says this is an adopted design (design-lab, 2026-12-30). The code gives these reasons:

- The Work on a joke tab keeps a score trail for each joke ("Score by version: …").
- The Practice tab shows the scores so far.
- The Saved tab can open a joke straight in Practice.
- The empty review state is a three-step guide, not a passive card.
- The code says: "Still the same three tabs and the same one-box, one-button review."

Other points checked against the rules:

## Open questions (design)

- Layout at phone widths was not run.
- Contrast and dark mode were not checked in a browser.
- Whether each tab has exactly one primary action was not checked button by button.
