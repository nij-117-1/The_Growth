# Chart.js Generator

## Summary

The Chart.js Generator turns numbers the person pastes in into a chart. There are two ways to make or change a chart:

- **Draw chart** (or **Draw from data**): builds the chart in the browser from the pasted numbers. No AI model is called and nothing is sent to a server.
- **Generate with AI** (or **Update chart with AI**): an optional second step. The AI model writes or changes the chart code from a description. This step does send data to the model.

The chart is shown in a preview, where it can be panned and zoomed. The person can download it as a PNG image or as an HTML file, edit the code, or restore an earlier version.

## Where it is reached

- Navigation board: the General category, section **Tools**, as **Charts** (`/general/charts`). Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Every URL:
  - `/general/charts` (the only page of this app).
- Redirects from old addresses (`MOVED_ADDRESSES` in `webui/src/features/navigation/lib/app-categories.ts`):
  - `/tools/charts` goes to `/general/charts`.
  - `/utilities/charts` goes to `/general/charts`.
- The General category hub (`/general`) lists it.
- Page title metadata: **Chart.js Generator | Tools**. The on-page title is **Chart.js Generator**.

## Sub-apps, tabs, and modes

None. There are no tabs. Two modes are part of the same page:

- **Draw** (local): uses the pasted data and the chosen chart type (**Bar**, **Line** or **Doughnut**).
- **AI** (optional): uses the description, the current code and any error from the last preview.

## Access

- The page is inside the `(authenticated)` route group. The layout checks sign-in (`validateIdentity`) and account readiness (`requireAccountReady`).
- The page is wrapped in `ToolSessions` with the tool id `tools.charts`. Saved work lives in the person's sessions, and the session list can be opened from the session bar.
- The AI step (`generateChartAction`) calls `getLlmForCurrentUser`, which checks identity and the per-user AI limit. Drawing does not call this action.

## Exits and outcomes

- **Download PNG:** saves `chart-<time>.png` of the chart.
- **Download HTML:** saves `chart-<time>.html`, which loads Chart.js from a public CDN when opened.
- **Earlier versions:** a picker, **Earlier versions**, opens an earlier chart.
- **Start a new chart:** clears the code and the result. Earlier versions are kept.
- **Leave the page:** the draft and the last chart come back on the next visit.
- **Outcomes:**
  - A chart in the preview, with the explanation and the code.
  - A chart that cannot be drawn, with **Fix with AI** and **Try again**.
  - A plain error under the data field or the AI field.

## Index

- `architecture.md`: parts, the server and browser split, the request paths, and the external calls (AI model and the Chart.js CDN).
- `flow.md`: steps and the page specification.
- `design.md`: layout, patterns, colour roles, and interaction rules.
- `data.md`: stored drafts, history, session records, and data sent out.
- `requirements.md`: numbered requirements with status.
- Architecture of the whole webui: `../../../webui/architecture.md`.

## Open questions

- The preview loads Chart.js from `https://cdn.jsdelivr.net` in the person's browser. Whether that is allowed on a given network was not tested.
- The preview stays white in dark mode, on purpose (from a code comment). Contrast was not checked in a browser.
- The PNG export, the pan and zoom and the phone layout were not run in a browser. Checked by reading the code.
- The AI step's output quality was not tested against real data.
