# Chart.js Generator: requirements

Status key: Built (code does it and the check was read), Partial, Not built, Unknown.

## Functional

- **CHARTS-FR-01** Built. A person can paste numbers and draw a bar, line or doughnut chart in the browser, with no AI call.
  - Acceptance: with the bar example and **Draw chart**, a chart appears in the preview and the note **Drawn in your browser. No AI was used.** shows; the network shows no model request.
  - Source: `webui/src/features/utilities/charts/components/pages/ChartsPage.tsx` (`handleDraw`); `lib/draw.ts`.
- **CHARTS-FR-02** Built. Pasted data is read as labels and one or more numeric series, and a bad row is named in the message.
  - Acceptance: a row with text in a number column shows **Row <n> ("<label>"): "<value>" is not a number.** under the draw button.
  - Source: `lib/draw.ts` (`parseChartData`).
- **CHARTS-FR-03** Built. The data is limited to 100 rows and 6 series.
  - Acceptance: 101 rows shows **Keep it to 100 rows.**; 7 columns show the series limit message.
  - Source: `lib/draw.ts` (`MAX_ROWS`, `MAX_SERIES`).
- **CHARTS-FR-04** Built. The person picks the chart type: Bar, Line or Doughnut.
  - Acceptance: the three chart type buttons are shown; the pressed one is used by the next draw.
  - Source: `ChartsPage.tsx`; `types/index.ts` (`CHART_TYPES`).
- **CHARTS-FR-05** Built. An optional AI step writes or changes the chart from a description.
  - Acceptance: with a description and **Generate with AI**, a chart appears with **AI-generated. Check the chart against your data before you rely on it.**
  - Source: `ChartsPage.tsx`; `actions/generate.ts`.
- **CHARTS-FR-06** Built. A description is required for the AI step.
  - Acceptance: an empty description shows **Instructions are required** and sends no request.
  - Source: `types/index.ts` (`ChartsFormSchema`, `custom_instructions`).
- **CHARTS-FR-07** Built. A chart that does not draw shows a plain explanation, with **Fix with AI** and **Try again**.
  - Acceptance: broken code shows **This chart could not be drawn** with one sentence from `explainChartError`; **Fix with AI** sends the error and the code once.
  - Source: `components/results/ChartPreview.tsx`; `lib/document.ts`.
- **CHARTS-FR-08** Built. The preview can be panned and zoomed, and reset to fit.
  - Acceptance: **Zoom in**, **Zoom out** and **Fit to view** change the view; drag pans.
  - Source: `components/results/ChartPreview.tsx`.
- **CHARTS-FR-09** Built. A chart can be downloaded as PNG or as HTML.
  - Acceptance: **PNG** saves `chart-<time>.png`; **HTML** saves `chart-<time>.html`.
  - Source: `ChartPreview.tsx` (`chart-png`, `handleDownloadHtml`).
- **CHARTS-FR-10** Built. The chart code can be edited by hand and redrawn without AI.
  - Acceptance: editing under **Edit the code yourself** and pressing **Redraw** redraws the chart.
  - Source: `components/results/CodeEditor.tsx`.
- **CHARTS-FR-11** Built. Earlier charts are kept (up to 20) and can be shown again.
  - Acceptance: a draw after a chart adds **Before drawing from data** to the history; the **Earlier versions** picker shows it.
  - Source: `lib/history.ts` (`MAX_VERSIONS = 20`); `ChartsPage.tsx` (`handleDraw`).
- **CHARTS-FR-12** Built. Work survives a reload.
  - Acceptance: after a reload the data, type, description and chart are back.
  - Source: `learning/explainer/hooks/usePersistedForm.ts`; `ChartsPage.tsx` (`STORAGE_KEY`).
- **CHARTS-FR-13** Built. **Start a new chart** clears the code and the result and keeps history.
  - Acceptance: after pressing it, the code field is empty and the picker still lists earlier charts.
  - Source: `ChartsPage.tsx` (`handleStartNew`).
- **CHARTS-FR-14** Built. The AI step is refused for a person not signed in, and it applies the per-user AI request limit.
  - Acceptance: `getLlmForCurrentUser` runs the identity check and the limiter before the model call.
  - Source: `webui/src/features/ai/lib/llm.ts`.
- **CHARTS-FR-15** Built. The app labels each chart with its source: **Drawn in your browser. No AI was used.** or the AI label.
  - Acceptance: the explanation line matches the chart's source.
  - Source: `components/results/ChartsResult.tsx`.
- **CHARTS-FR-16** Partial. The preview needs the public Chart.js CDN.
  - Acceptance: with the CDN blocked, the preview shows **Chart.js could not be downloaded. Check your connection, then try again.**
  - Source: `lib/document.ts` (`CHART_CDN`, `explainChartError`).
  - Why Partial: the CDN path was read from code; the blocked case was not run.
- **CHARTS-FR-17** Built. Only the AI step sends data to a model.
  - Acceptance: the draw path makes no request to the server or to a model; the AI step's note lists what is sent.
  - Source: `ChartsPage.tsx` (`handleDraw`, AI note); `actions/generate.ts`.

## Non-functional

- **CHARTS-NFR-01** Built. Touch targets are 44px up to `lg`; the code editor text is 16px on phones.
  - Acceptance: buttons carry `h-11` below `lg`; the editor is `text-base` below `lg`.
  - Source: `ChartsPage.tsx`; `components/results/CodeEditor.tsx`; `webui/src/app/(authenticated)/general/layout.tsx`.
- **CHARTS-NFR-02** Built. Language: the interface text is English.
  - Acceptance: visible strings are English.
  - Source: the component files.
- **CHARTS-NFR-03** Built. Limits on input size: data 20,000 characters; description 2,000; chart code 60,000.
  - Acceptance: longer input shows the message from `ChartsFormSchema`.
  - Source: `types/index.ts`.
- **CHARTS-NFR-04** Unknown. Retention of data sent to the AI model is set by the model provider. No period is stated in the code.
  - Acceptance: a written statement from the configured provider. Not checked here.
  - Source: none in the repository.
