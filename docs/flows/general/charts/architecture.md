# Chart.js Generator: architecture

## Parts

- **Page route** `webui/src/app/(authenticated)/general/charts/page.tsx`: a server component. It sets the browser title and wraps the page in `ToolSessions` with the tool id `tools.charts` and the session picker.
- **ChartsPage** `webui/src/features/utilities/charts/components/pages/ChartsPage.tsx` (client): the examples, the data field, the chart-type buttons, **Draw chart**, the AI section, the earlier-versions picker, the own-code section, and the result or empty state. Uses `ExplainerPageShell` with the back label **Edit data** and the result label **View chart** on phones.
- **ChartsResult** `.../components/results/ChartsResult.tsx` (client): the preview card, the explanation card (with its source line), and the code card.
- **ChartPreview** `.../components/results/ChartPreview.tsx` (client): runs the chart code in a sandboxed frame, provides pan, zoom and **Fit to view**, the **PNG** and **HTML** downloads, and the error box.
- **CodeEditor** `.../components/results/CodeEditor.tsx` (client): the hand-edit area with **Redraw**.
- **generateChartAction** `.../actions/generate.ts` (Server Action): checks the input, calls the AI model through `runStructured`, and returns the chart code.
- **Drawing** `.../lib/draw.ts` (pure, browser): parses the pasted numbers, builds the Chart.js code for the chosen type, and writes the one-sentence explanation.
- **Document builder** `.../lib/document.ts` (pure): builds the HTML page the frame runs. It includes a small bridge script that reports the drawing result and the PNG export to the parent page. It also turns an error message into a plain sentence.
- **History** `.../lib/history.ts` (client hook `useChartHistory`): keeps up to 20 earlier charts.
- **Prompts** `.../lib/prompts.ts`: the instructions for the AI step and its output schema.
- **Types** `.../types/index.ts`: the form schema (`ChartsFormSchema`), the action input, and the response.
- **Shared pieces**: `usePersistedForm`, `useToolRequest`, `ExplainerPageShell`, `DraftStatus`, `FormActions`, `OptionalFields`, `EmptyState`, and `fields.tsx` in `webui/src/features/learning/explainer/`; and the session store in `webui/src/features/sessions/`.

## Server and browser split

- **Browser:** drawing from pasted numbers, the preview, the pan and zoom, the PNG and HTML downloads, the code editor, and the history. Drawing from data does not reach the server.
- **Server:** only the AI step (`generateChartAction`). It validates the input, calls the model and returns the code. The browser never holds the model key.
- **Why it matters:** the preview runs the chart code in a frame with scripts allowed but without access to the page's own data (`sandbox="allow-scripts"`). Chart.js is loaded by the frame from a public CDN, so the frame makes a network request to that CDN.

## Request paths

Drawing from data (no AI):

```
Draw chart / Draw from data → ChartsPage.handleDraw
  → parseChartData (browser) → error shown under the button, or
  → buildChartCode(type, data) → setResult (source: "local")
  → addVersion (history, and "Before drawing from data" for the previous chart)
  → ChartPreview renders the code in a sandboxed frame
```

AI step:

```
Generate with AI / Update chart with AI → ChartsPage (react-hook-form, ChartsFormSchema)
  → useToolRequest.execute → generateChartAction (server)
  → ChartsActionInputSchema.safeParse
  → getLlmForCurrentUser → identity + per-user AI limit + model
  → runStructured (sections: Custom instructions, Data input, Previous code, Render error)
  → model returns the code and a message (one forced tool call, return_chart_code)
  → { answer_message, chart_div_code, status }
  → browser: set previous_code, show result, add a history version
```

Preview and export:

```
ChartPreview → sandboxed frame (buildDocument) → Chart.js from the CDN
  → frame reports draw status to the page (ready or error)
  → PNG: the page asks the frame to export; the frame returns a PNG data URL
  → HTML: the page builds a file from the same document
```

## Connections to other apps

- None. The charts are not read by another app, and this app reads nothing from another app.

## AI and external calls

- **AI model (server, only for the AI step):** the sections are labelled **Custom instructions** (the description), **Data input** (the pasted numbers), **Previous code** (the current chart code, optional) and **Render error** (only for **Fix with AI**). Empty sections are sent as "Not provided". Temperature is fixed in code at 0.4.
- **Drawing from data:** no model call. The chart is built from the numbers in the browser.
- **Chart.js CDN (browser frame):** the preview and the HTML download load `https://cdn.jsdelivr.net/npm/chart.js@4`. The person's browser makes this request; the server does not.
- **On failure (AI step):** **The chart could not be generated.** followed by the reason. Other messages: **The AI request failed. Try again.** (when no reason is given), or the per-user limit message.
- **On failure (preview):** a plain sentence from `explainChartError`, for example **Chart.js could not be downloaded. Check your connection, then try again.** (the CDN could not be reached), or **The code has a typing mistake, so the browser cannot read it.**
- Every AI result says **AI-generated. Check the chart against your data before you rely on it.** Drawn results say **Drawn in your browser. No AI was used.**
- eu-compliance-review applies to the AI step: the data and the description are sent to the model.
