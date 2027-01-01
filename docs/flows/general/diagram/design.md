# Diagram Generator: design

## Layout

### Desktop (1366 by 768 and wider)

- The page uses the `workspace` layout of `ExplainerPageShell`: the form on one side and the result on the other, so the diagram is visible while the form is still open.
- Before any result, the form is the main column and the empty state sits beside it.
- The header has the title, the one-line description and the draft status control on the right.
- Under the drawn diagram comes the **What should change?** box, then the AI message card, then the code card.
- Code card: heading, a **Download** button on the right, the code block (scrollable, up to 24rem tall), the earlier-versions picker, and the code editor in a collapsed disclosure.

### Phone

- One column. The form and the result are separate views: the shell provides a phone button **New query** (return to the form) and **View last result** (open the result). Their text comes from `ExplainerPageShell`.
- Touch targets are 44px (`h-11`) on phones and `lg` and down. From the `lg` width up they shrink to 32px (`lg:h-8`).
- The Draw.io editor is 560px tall, or 60% of the screen height on phones (`max-lg:h-[min(560px,60svh)]`). **Expand** opens it full screen on phones (the dialog takes the whole screen and respects the top and bottom safe areas).
- The Mermaid drawing area keeps its own zoom and pan controls. Not run in a browser at phone width; see open questions.

## Patterns

- **Tabs:** the format choice (**Mermaid** / **Draw.io**). Full width on phones.
- **Example chips:** three small buttons in a row, labelled **Examples:**.
- **Collapsible disclosures:** **Start from your own code**, **See what the code looks like** (sample), **Edit the code yourself**.
- **Change box:** a card with a text field, a hint, and one primary button. Full width on phones, auto width from `sm` up.
- **Alert:** red bordered box for a drawing error (**This diagram could not be drawn**), with **Fix with AI**.
- **Picker:** a select for **Earlier Mermaid versions** or **Earlier Draw.io versions**.
- **Dialog:** the Draw.io editor when expanded.
- **Empty state:** icon, heading, one sentence with an example, centred.

## Colour roles

- **Primary action:** **Generate diagram**, **Update diagram**, **Fix with AI** (the main button in its box).
- **Secondary action:** **Start a new diagram**, **Download**, **Redraw**, **Expand** (outline or ghost buttons).
- **Warning or error:** the drawing-error box (destructive border and text).
- **Muted text:** hints, the AI notes, the draft status line.
- **Card surfaces:** the change box uses the card colour with a border. The Draw.io editor frame uses a white background (from the embedded editor).
- Mermaid drawing uses zinc grey text for its loading and empty text (`text-zinc-500`). This is an exception; see below.

## Type and spacing

- Code text is monospaced. In the code editor, text is 16px on phones and 12px from `lg` up, so iOS does not zoom on focus.
- The form uses a gap of four units between sections.
- The form width is the workspace column (no fixed cap; the shell sets the width).

## Interaction rules

- **Destructive actions:** **Clear saved draft** and **Reset to defaults** use the two-tap pattern. The first tap changes the label to **Tap again to clear** or **Tap again to reset**; the second tap does it. **Start a new diagram** has no confirm; the history is kept, so nothing is lost for good.
- **Progressive disclosure:** the sample and the own-code field are collapsed. The earlier-versions picker shows in the form while no result is on screen, and inside the code card once there is one.
- **Ctrl+Enter** submits the instruction and details fields (the shared text field).
- **Keyboard and screen readers:** the tab list has an aria-label (**Diagram format**). The example group has an aria-label (**Load an example**). The code editor has an aria-label (**Diagram code**). Errors use `role="alert"`. Status lines (for example **Rendering diagram…**) use `role="status"`. Disclosure summaries are at least 44px tall.
- **Stop waiting** lets the person leave a long wait. Focus moves to the notice.
- **Reduced motion:** the spinner uses `motion-safe:animate-spin` (no spin when the person asks for reduced motion).
- **AI labelling:** every AI output says so: **AI-generated. Check the diagram before you rely on it.**, and the form says what is sent.

## Exceptions to webui/AGENTS.md

- The code has an **Adopted design** comment (design-lab, 2026-12-30). It opens on the last diagram, uses a workspace layout with the form only at the start, has a **What should change?** box under the diagram, keeps the version picker with the code, and shows a sample of the code when empty. These differences are intended.
- The Mermaid drawing area and its loading and empty text use fixed zinc colours (`text-zinc-500`), not theme tokens. The reason is not given in the code. Not changed here.
- The Draw.io iframe background is `bg-white`, a fixed colour, because the embedded editor draws on white.

## Open questions

- Colour contrast in light and dark mode was not checked in a browser.
- The phone layout (New query and View last result buttons) and the Draw.io dialog on a phone were not run; checked by reading the classes.
