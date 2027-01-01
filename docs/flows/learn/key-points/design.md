# Key Points: design

## Layout

Desktop (from `md`):

- The shared explainer shell shows the form on one side and the result on the other, in a wide centred column.
- The result starts with the toolbar, then the summary card, then the main points card.
- The "Next up" row sits at the top of the main points card, above the open points.

Phone (below `md`):

- The form and the result are separate views. The shell's "View last result" button opens the result; "New query" returns to the form (the shell's default labels).
- Main points are shown without the card frame (the card drops its padding and border on phones), so the list reads as one column.
- Touch targets: the example topic buttons and the point buttons are 44 pixels tall on phones (`min-h-11`).

Tablet and landscape phone (`md` to `lg`): the shared controls keep touch size and 16 pixel field text from `learning/layout.tsx`.

## Patterns and where they appear

- Form: Topic and two selects, with the submit button and an AI note under it.
- Dashed card: the empty state, before any map.
- Card with a header count: the main points card, with "Main points" and the count on the right.
- Progress bar: a thin bar under the count (the points understood).
- Row with two buttons: each point has "I get this" and "Explain".
- Disclosure: the ticked points are folded under "Understood ({n})".
- Callout: the summary, the practical example, the "Next up" row, and the completion message. Each has an icon and a tone.
- Toolbar: Copy, Download, Regenerate.

## Colour roles

- Primary action: "Show main points", and "Explain next" or "Go to it" in the "Next up" row.
- Toolbar actions (Copy, Download, Regenerate) use the shared outline and ghost styles.
- Secondary: "I get this" when not ticked (outlined); "I get this" when ticked (secondary fill).
- Muted text: the AI notes, "No details yet.", and the count on the right of "Main points".
- Warning or error: the red alert lines with a warning icon.
- Success: the "Practical example" callout and the completion callout use the success tone.
- Surface tints: the "Next up" row uses a light primary tint and a primary border. The empty state uses a dashed border.

The code uses the shared theme tokens (for example `text-muted-foreground`, `bg-primary/5`, `border-primary/30`). No raw colours were read.

## Type and spacing rules the code relies on

- Page heading and description from the shared shell.
- "Next up" label: extra small, semibold, uppercase, tracked, primary colour.
- The point name: bold enough to scan. Its main point sentence sits under it.
- The summary and the detail use Markdown rendering (`MarkdownContent`).
- Spacing: 3 to 4 units between blocks inside a card.

## Interaction rules

- Destructive actions: a new map that would lose explanations or ticks asks first, naming the topic ('Replace the points for "{topic}"? Its explanations and ticks will be lost.'). The browser confirm is the only guard.
- Ticks are not destructive; they can be changed at any time. Ticks are local.
- Progressive disclosure: a point's explanation is loaded only when the person opens it. The ticked points are folded under "Understood ({n})". The draft options are in a menu.
- Keyboard: "Go to it" moves focus to the point. The expand buttons report their open state.
- Screen readers: the detail loading line is `role="status"`; its error is `role="alert"`. The tick button reports its pressed state. The expand button's label changes between "Explain {concept}" and "Hide {concept}".
- Reduced motion: the progress bar and the spinner use motion-safe classes, so they stop for people who prefer reduced motion.
- AI labelling: the form note and the result note say the output is AI-generated and name the data sent.

## Exceptions to the project UI rules (webui/AGENTS.md)

The page is marked as an adopted design in its code:

- After the map is made, the points still to learn come first, with a "Next up" pointer and a progress bar. Ticked points fold into one group at the bottom. The empty state offers example topics that fill the form in one tap. The tick button keeps one fixed label. The code header gives this reason: to show the next step and what is left. The two-pass flow, form and saved sessions are the same as before.
- The "I get this" button keeps its label "I get this" and changes only its pressed state. The rules in `AGENTS.md` do not ask for a different design here, so no other exception is noted.
