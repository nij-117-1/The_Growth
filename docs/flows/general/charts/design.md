# Chart.js Generator: design

## Layout

### Desktop (1366 by 768 and wider)

- The explainer shell's `workspace` layout: the form on one side, the preview on the other, so the chart stays visible while the data is edited.
- The header has the title, the description and the draft status control on the right.
- The form is a single column: examples, data field, chart type buttons, the draw button with its note, the AI section, the earlier-versions picker, and the own-code section.
- The result is a stack: the preview card (at most 480px tall, and at most 70% of the screen height), the explanation card, and the code card.

### Phone

- Two views through the shell: the form (its back label is **Edit data**) and the chart (**View chart**).
- Touch targets are 44px (`h-11`) up to `lg`. The chart type buttons are 44px and the **Draw chart** button is 48px (`h-12`) on phones.
- The PNG and HTML buttons hide their icons below `sm` and keep the words; each keeps a 44px target.
- The code editor text is 16px on phones and 12px from `lg` up.

## Patterns

- **Example chips:** three small buttons in a row with the label **Examples:**.
- **Segmented choice:** the chart type is three equal buttons in a row, with `aria-pressed`. The chosen one is filled.
- **Primary and secondary actions:** **Draw chart** is the main full-width button. The AI button is an outline button below a divider, so the AI step reads as optional.
- **Preview frame:** a white box with pan and zoom, and a small toolbar above it.
- **Disclosures:** **Start from your own code** (form) and **Edit the code yourself** (result).
- **Alert:** red-bordered box for a drawing error, with **Technical details**, **Fix with AI** and **Try again**.
- **Empty state:** icon, title, text and a small sample in a code-style box.

## Colour roles

- **Primary action:** **Draw chart** / **Draw from data** (filled), and the pressed chart type.
- **Secondary action:** the AI button, **Start a new chart**, the toolbar buttons (outline).
- **Error:** the drawing error box and the field error text (destructive colour).
- **Muted text:** the notes under the draw button and the AI button, and the explanation source line.
- **Preview frame:** white. The frame is white in dark mode on purpose, so the preview matches the exported PNG (from a code comment).
- The sample in the empty state uses the muted background and foreground colours.

## Type and spacing

- The form uses a gap of five units between sections. The AI section has a top divider.
- The data field's placeholder and the code editor use the monospace font for code.
- The draw button text is larger than other buttons on phones (base size), and small from `lg` up.

## Interaction rules

- **Destructive actions:** the draft status controls use the two-tap pattern (**Tap again to reset**, **Tap again to clear**). **Start a new chart** has no confirm; earlier versions are kept.
- **Progressive disclosure:** the own-code section and the code editor are collapsed. The earlier-versions picker is shown only when there is a version.
- **Honest labelling:** the draw note says **Drawn in your browser. Nothing is sent to an AI model.**; the AI note says what is sent and that the preview loads Chart.js from a public CDN.
- **Keyboard and screen readers:** the chart type group is labelled (**Chart type**). The examples group is labelled (**Load an example**). The AI section has a labelled heading (**Ask AI (optional)**). Errors use `role="alert"`. Zoom buttons have names (**Zoom in**, **Zoom out**, **Fit to view**). The preview frame has a title (**Chart preview**).
- **Reduced motion:** the spinner uses `motion-safe:animate-spin`.
- **Pan and zoom:** the viewport uses `touch-none` so touch drags pan the chart.

## Exceptions to webui/AGENTS.md

- The code has an **Adopted design** comment (design-lab, 2026-12-30). Its differences are stated there: drawing is the main action and needs no AI, the AI step is optional, the chart type is a picker that the examples also set, and the result shows a source line. The phone switches to the result after each draw.
- The preview background is a fixed white (`bg-white`), so the chart looks the same in dark mode. The code says why.

## Open questions

- Contrast in light and dark modes was not checked in a browser.
- The phone view switch after a draw (`showResultKey`) and the pan and zoom were not run; checked by reading code.
