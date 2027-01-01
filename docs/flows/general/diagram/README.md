# Diagram Generator

## Summary

The Diagram Generator turns a plain-words description of a process or system into a diagram. The person describes what to draw (and optionally the background), the AI model writes the diagram code, and the app draws it. There are two formats:

- **Mermaid:** text-based diagram code, drawn in the page.
- **Draw.io:** diagrams.net XML, drawn in an embedded Draw.io editor.

The person can then edit the code or the diagram, ask for a change in one sentence, download the code, and restore an earlier version. Each generated diagram is AI-generated and the app says so.

## Where it is reached

- Navigation board: the General category, section **Start here**, as **Diagram** (`/general/diagram`). Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Every URL:
  - `/general/diagram`. The Mermaid and Draw.io tabs are on this one page; there is no separate address for either tab.
- Redirects from old addresses (`MOVED_ADDRESSES` in `webui/src/features/navigation/lib/app-categories.ts`):
  - `/tools/diagram` goes to `/general/diagram`.
  - `/utilities/diagram` goes to `/general/diagram`.
- The General category hub (`/general`) lists it.
- Page title metadata: **Diagram Generator | Tools**. The on-page title is **Diagram Generator**.

## Sub-apps, tabs, and modes

- **Mermaid tab** (`format` = `mermaid`): the diagram is drawn in the page by the `mermaid` package. Purpose: quick text-based diagrams for documents. Shares the same form draft and the same history as the Draw.io tab. Each format keeps its own code field (`existing_mermaid`) and its own earlier versions list.
- **Draw.io tab** (`format` = `drawio`): the diagram is drawn by the diagrams.net editor in an iframe. Purpose: shapes you can move around. Shares the same form draft and history. Its code field is `existing_drawio`.
- Inside the result, the **Edit the code yourself** section and the **Redraw** button are a mode of the same page: they change the code by hand, without the AI.
- The **Expand** button on the Draw.io editor opens the same editor in a full-screen dialog.

## Access

- The page is inside the `(authenticated)` route group. The layout checks that the person is signed in (`validateIdentity`) and that the account is ready (`requireAccountReady`).
- The generate Server Action (`generateDiagramAction`) calls `getLlmForCurrentUser`, which checks the signed-in identity again and applies a per-user limit on AI requests.
- The app's saved drafts and history belong to the signed-in person, through the tool-session store (see `data.md`).

## Exits and outcomes

- **Download:** **Download .mmd** (Mermaid) or **Download .drawio** (Draw.io). Saves the code as a file.
- **Start a new diagram:** clears the form's code fields and the result. No confirm step. The earlier versions stay in the history list.
- **Earlier versions:** a picker (**Earlier Mermaid versions** or **Earlier Draw.io versions**) opens an earlier diagram for the current format.
- **Leave the page:** the draft and the last diagram are kept and come back on the next visit.
- **Outcomes:**
  - A drawn diagram, the AI explanation (if any), and the code.
  - A render error with **Fix with AI**.
  - A plain failure message.

## Index

- `architecture.md`: parts, server and browser split, request path, and external calls.
- `flow.md`: steps and the page specification.
- `design.md`: layout, patterns, colour roles, interaction rules.
- `data.md`: stored drafts, history, session records, and the data sent to the model and to diagrams.net.
- `requirements.md`: numbered requirements with status.
- Architecture of the whole webui: `../../../webui/architecture.md`.

## Open questions

- The **Draw.io** editor is an external iframe from `https://embed.diagrams.net`. It needs internet access, and the diagram XML is sent to that embed while it is open. Whether the operator's network allows it was not tested.
- Drawing at phone widths, the dialog's sizes and the Mermaid zoom controls were not run in a browser. Checked by reading the classes only.
- The Draw.io save and autosave flow was read from the embed protocol code; it was not run against the live embed.
- Whether a direct call to the generate action without a session is refused was not tested; the identity check is read from `llm.ts`.
