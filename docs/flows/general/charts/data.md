# Chart.js Generator: data

## Stored records

### 1. Draft (the form and the last chart)

- **Name:** the draft of the page, key `tools.charts.generate.v1`.
- **Storage:** the active tool session on the server (inside `ToolSessions`). If the server session is not available, this device's local storage is used.
- **Server file:** `<user-data folder>/<username>/sessions-tools.charts.json`. The user-data folder is `USER_DATA_DIR` if set, otherwise `DATA_DIR/user-data`.
- **Owner key:** the signed-in username, from `validateIdentity`. The session id is set by the session bar (the first session is `main`).
- **Write frequency:** debounced on each change to the form, and again when the result changes.

Fields of the draft:

- **form**: the form values, in section 2.
- **result**: the last chart result or nothing, in section 3.

### 2. Form values

- **data_input**: text. The pasted numbers. Required; 1 to 20,000 characters after trimming. Set by the person. Default: the bar example data (`Month, Sales` and three rows).
- **chart_type**: text. One of `bar`, `line`, `doughnut`. Default `bar`. Set by the person (buttons).
- **custom_instructions**: text. The description for the AI step (label **What chart do you want?** or **What should change?**). Required for the AI step; 1 to 2,000 characters. Set by the person. Default: the bar description.
- **previous_code**: text. The chart code. Optional; up to 60,000 characters. Set by the app after a draw or an AI result, or by the person in the own-code section. Default empty.

### 3. Result

- **answer_message**: text. The explanation. Set by the app for a local draw, built from the chart type, the number of rows and the series names. For example, a bar chart of three rows with one column gives **A bar chart with 3 rows from 1 series (Sales). Check the labels and numbers against your data.** Or the model's message for an AI result. May be empty.
- **chart_div_code**: text. The chart code (HTML with a Chart.js script). Set by the app or the model, then by the person when edited.
- **status**: text. `success` by default.
- **source**: text, optional. `local` for a chart drawn in the browser, `ai` for a model result. Not set on older results.

### 4. Version history

- **Name:** the chart history list, key `tools.charts.history.v1`.
- **Storage:** the same storage as the draft.
- **Write frequency:** on each new chart (draw, AI result, or a draw that replaces a previous chart, which also keeps that chart).
- **Maximum:** 20 versions. The oldest are dropped. A version equal to the latest one is not added.

Fields of one version:

- **code**: text. The chart code. Required.
- **savedAt**: text, ISO date and time. Required. Set by the app.
- **label**: text, optional, up to 80 characters. One of: the AI description that made it, **Before drawing from data**, or **<Bar|Line|Doughnut> from your data**.

### 5. Session record (shared store)

As described for the Diagram Generator (`data.md` in `docs/flows/general/diagram/`): an id, a name, created and updated times, and a set of key and value text pairs. Limits: 100 sessions per tool, 2 MB per value, 8 MB per session.

## Example record

This is an **Example** draft with made-up values.

```
form:
  data_input: "Rent 1200, Food 450, Travel 180, Savings 600"
  chart_type: "doughnut"
  custom_instructions: "Doughnut chart of my monthly budget with percentages in the labels."
  previous_code: "<div>...</div>"
result:
  answer_message: "A doughnut chart with 4 rows from Value. Check the labels and numbers against your data."
  chart_div_code: "<div>...</div>"
  status: "success"
  source: "local"
```

## What is sent out

- **Drawing from data:** nothing leaves the browser. The message on the page says **Nothing is sent to an AI model.**
- **AI step (to the model, from the server):** the labelled sections **Custom instructions**, **Data input**, **Previous code** (if any) and **Render error** (only for **Fix with AI**). Empty parts are sent as "Not provided".
- **Chart.js CDN (from the browser):** the preview and the HTML download load `https://cdn.jsdelivr.net/npm/chart.js@4`. The request carries the browser's usual information to that CDN; the app sends no person's data with it.

## Lifecycle

- **Created:** the draft on the first change; a history version on each chart.
- **Changed:** each draw, AI result or edit changes the draft and the result; a history version is added for a draw or an AI result (not for an edit in the code editor, which is shown as the current code only).
- **Deleted:**
  - **Clear saved draft** (or **Clear this chart** in a session), after a second tap, removes the draft.
  - **Reset to defaults**, after a second tap, returns the form to the defaults; history is kept.
  - **Start a new chart** clears the code and the result; history is kept.
- **Exported:** **PNG** saves an image file; **HTML** saves `chart-<time>.html`. Neither saves the history.
- **Old records:** a version stays until 20 newer ones push it out.

## Links to other apps' data

None.

## Open questions

- The code editor's edits are shown as the current chart but do not add a history version; this was read from `ChartsPage.tsx` (`showCode`), not run.
- The exact session file name follows the pattern in `session-repo.ts`. Not opened on a real account.
