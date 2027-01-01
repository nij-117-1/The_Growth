# Chart.js Generator: flow

## Steps

1. **Open the page** at `/general/charts`. The last draft (data, type, and chart) is restored. With nothing saved, the empty state **No chart yet** shows, with a small sample of data.
2. **Paste the data** into **Your data** (or press an example: **Bar**, **Line**, **Doughnut**, which also sets the chart type and a description).
   - Format: comma or tab separated. The first column is the label. Headings in the first row are allowed.
   - Branch: data that cannot be read shows a red message under the **Draw chart** button, and no chart is drawn.
3. **Choose the chart type:** **Bar**, **Line** or **Doughnut** (the chosen type is pressed).
4. **Press Draw chart** (or **Draw from data** when a chart already exists).
   - The chart is built in the browser, with no AI call. The preview shows it.
   - The explanation reads **Drawn in your browser. No AI was used.**
   - If a chart already existed, it is kept in **Earlier versions** under **Before drawing from data**.
5. **Read or change the chart:**
   - Pan and zoom with the preview controls: **Zoom out**, **Zoom in**, **Fit to view**.
   - Download with **PNG** (an image) or **HTML** (a page that loads Chart.js).
   - Edit the code under **Edit the code yourself** (in the code card of the result), then press **Redraw**.
6. **Optional, ask AI:** in **Ask AI (optional)**, describe the chart, or what should change, then press **Generate with AI** (or **Update chart with AI** when a chart exists).
   - The button shows **Plotting…** while it runs. **Stop waiting** is offered.
   - Branch: a failure shows a red message under the AI field; the typed description is kept.
7. **Fix a chart that does not draw:** the preview box **This chart could not be drawn** shows a plain sentence and **Fix with AI** (sends the error and the code to the model, one AI call) and **Try again** (draws again without changes).
8. **Earlier versions:** pick from **Earlier versions** to show an older chart.
9. **Start over:** **Start a new chart** clears the code and the result. Earlier versions are kept.

## Page: Chart.js Generator

### Identity

- Route: `/general/charts`.
- Source: `webui/src/app/(authenticated)/general/charts/page.tsx` (server component; wraps a client component in `ToolSessions`).
- Route group: `(authenticated)`. The real URL is `/general/charts`.
- Component: `webui/src/features/utilities/charts/components/pages/ChartsPage.tsx` (client).

### Purpose

Turn pasted numbers into a chart, drawn in the browser, and optionally change it with AI.

### Layout regions

1. Page header: title, one-line description, and the draft status control.
2. Form side: examples, the data field, chart type buttons, the draw button and its note, the AI section, the earlier-versions picker, the own-code section, and the start-over button.
3. Result side: the preview card, the explanation card, and the code card.
4. Empty state (result side, before any chart).

### On-screen text

Header and shell (`ChartsPage.tsx`, `ExplainerPageShell`):

- Title: **Chart.js Generator**.
- Description: **Turn your numbers into a chart you can download or paste into a web page.**
- Busy label: **Plotting your chart…**. Back label on phones: **Edit data**. Result label on phones: **View chart**.

Examples (group label **Load an example**):

- Label **Examples:**, buttons **Bar**, **Line**, **Doughnut**.
- Bar: data `Month, Sales` with rows `Jan, 12`, `Feb, 19`, `Mar, 3`; description **Bar chart of monthly sales, blue bars with rounded corners.**
- Line: data `Week, Visitors, Sign-ups` with four rows; description **Line chart with two smooth lines and a legend.**
- Doughnut: data `Rent 1200, Food 450, Travel 180, Savings 600`; description **Doughnut chart of my monthly budget with percentages in the labels.**

Data field:

- Label **Your data**. Placeholder **Paste a table with headings in the first row, or lines such as Jan 12, Feb 19, Mar 3**. Hint **Comma or tab separated. The first column is the label.**

Chart type:

- Group label **Chart type**. Buttons **Bar**, **Line**, **Doughnut** (pressed one is filled).

Draw:

- Button **Draw chart** (or **Draw from data** when a chart exists).
- Note **Drawn in your browser. Nothing is sent to an AI model.** and, when a chart exists, the added sentence **This replaces the chart shown now; it stays in Earlier versions.**

AI section:

- Heading **Ask AI (optional)**. Text **Describe a new chart, or what should change in the current one.**
- Field label **What chart do you want?** (no chart) or **What should change?** (chart exists). Placeholder **Chart type, colors, labels, theme…**.
- Button **Generate with AI** (or **Update chart with AI**); pending **Plotting…**.
- Note **AI-generated. Sends your data, this description and the chart code to the AI model. The preview loads Chart.js from a public CDN.**

Earlier versions:

- Label **Earlier versions**. Placeholder **Show an earlier chart…**. Each item shows the date and time and the first 40 characters of its label.

Own code:

- Disclosure **Start from your own code**. Field label **Chart code (optional)**. Placeholder **Paste Chart.js code to change it…**. Hint **Each run changes this code. New charts are filled in here.**

Start over: **Start a new chart**.

Empty state (`ChartsPage.tsx`):

- Title **No chart yet**.
- Text **Paste your numbers, pick a type, and press Draw chart. Your chart appears here. For example:** with the sample `Month, Sales` / `Jan, 12` / `Feb, 19` / `Mar, 3`.

Result (`ChartsResult.tsx`, `ChartPreview.tsx`, `CodeEditor.tsx`):

- Explanation line: **Drawn in your browser. No AI was used.** or **AI-generated. Check the chart against your data before you rely on it.**
- Code card heading **Chart code**. Disclosure **Edit the code yourself**, text area aria-label **Chart code**, button **Redraw**.
- Preview: frame title **Chart preview**; loading text **Rendering chart…**; zoom buttons aria-labels **Zoom out**, **Zoom in**, **Fit to view**; downloads **PNG** and **HTML**.
- Drawing error box: heading **This chart could not be drawn**, disclosure **Technical details**, buttons **Fix with AI** and **Try again**.

Validation and draw messages (`lib/draw.ts`, `types/index.ts`):

- **Paste some numbers first.** (empty data).
- **Add a number after each label, such as Jan, 12.**
- **Add at least one row of numbers under the headings.**
- **Keep it to 100 rows.** and **Keep it to 6 series (columns after the label).** (limits).
- **Row <n> has no label in its first column.**
- **Row <n> ("<label>") has <x> after the label, expected <y>.**
- **Row <n> ("<label>"): "<value>" is not a number.**
- **"<item>" needs a number at the end, such as "Jan 12".**
- Form: **Data input is required**; **Keep the data under 20,000 characters**; **Instructions are required**; **Keep the instructions under 2,000 characters**; **The chart code is too long to send. Start a new chart.**
- Action failure: **The chart could not be generated. <reason>**.

Preview explanations (`lib/document.ts`, `explainChartError`):

- **Chart.js could not be downloaded. Check your connection, then try again.**
- **The code tries to import a library, which the preview cannot do.**
- **The code has a typing mistake, so the browser cannot read it.**
- **The code asks for a chart type or option that Chart.js does not have.**
- **The code uses something that does not exist.**
- **The code ran but did not draw a chart.**
- **The code stopped with an error.**

### States

- **Empty:** **No chart yet** with the sample data. Nothing is sent.
- **Loading (draw):** none; drawing is immediate. **Rendering chart…** shows while the preview loads.
- **Loading (AI):** **Plotting…** on the button, **Plotting your chart…** in the progress box, and **Stop waiting**. The form stays visible and disabled.
- **Error:** drawing errors appear under the **Draw chart** button; AI errors appear under the AI field; a chart that will not draw shows the preview error box. The typed data and description are kept.
- **Success:** the preview, the explanation (with its source line), and the code card.

### Actions

- **Examples:** replace the data, the type and the description. Clears the current chart. No confirm.
- **Chart type buttons:** choose the type for the next draw.
- **Draw chart / Draw from data:** builds the chart in the browser. Replaces the shown chart; the old one stays in **Earlier versions**. No confirm.
- **Generate with AI / Update chart with AI:** one AI request. No confirm.
- **Fix with AI:** one AI request with the error and the code.
- **Try again:** draws the same code again.
- **Zoom out, Zoom in, Fit to view:** change the preview view only.
- **PNG / HTML:** download the chart. No confirm.
- **Redraw:** draws the code from the code editor. No AI call.
- **Start a new chart:** clears the code and the result. No confirm (earlier versions are kept).
- **Reset to defaults / Clear:** the draft status controls, with the two-tap pattern (**Tap again to reset**, **Tap again to clear**). **Clear this chart** appears when the page is inside a session.

### Data on this page

See `data.md`.
