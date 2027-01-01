# Diagram Generator: flow

## Steps

1. **Open the page** at `/general/diagram`. The last draft (form and result) is restored.
   - Branch, no diagram yet: the empty state **No diagram yet** shows on the result side.
   - Branch, a draft with a diagram: the result and its code show.
2. **Pick a format** with the tabs **Mermaid** or **Draw.io**. The result shown is only the one for the chosen format. Switching tabs does not delete the other format's code.
3. **Describe the diagram**:
   - Optional: press an example (**Flowchart**, **Sequence**, **Mind map**). This clears the current result and fills the instruction and details.
   - Type **What should the diagram show?** (placeholder **e.g. Flowchart of the login flow**). Required.
   - Optional: **Details (optional)**.
   - Optional: open **Start from your own code** and paste Mermaid or Draw.io code to change it.
   - Branch: an empty instruction shows **Instruction is required**, and the request does not run.
4. **Press Generate diagram.** The button becomes **Drawing…**, and the progress box says **Drawing your Mermaid diagram…** (or Draw.io).
   - Branch: **Stop waiting** stops the wait. The server may still finish; nothing new is shown (**Stopped waiting. The server may still finish, and nothing new is shown.**).
   - Branch: failure shows a red message and keeps the typed words.
5. **Check the result:**
   - Mermaid: the page draws the diagram. Shows **Rendering diagram…** while it draws. If the code cannot be read, the box **This diagram could not be drawn** shows a short reason and **Fix with AI**.
   - Draw.io: the editor loads the diagram. If the XML has no diagram root, the box **The Draw.io code is incomplete or broken.** shows with **Fix with AI**.
6. **Change it** (optional):
   - Type in **What should change?** and press **Update diagram** (or Ctrl+Enter). The current code is sent with the new words, and the result is replaced. The words are cleared only after success.
   - Or edit the code under **Edit the code yourself**, then press **Redraw**.
   - Or edit the diagram in the Draw.io editor. Autosave keeps the edits; **Save** adds a version to the history.
7. **Use the result:** **Download .mmd** or **Download .drawio**, or pick an earlier version from **Earlier Mermaid versions** (or Draw.io versions) while no result is showing.
8. **Start over:** **Start a new diagram** clears the fields and the result.

## Page: Diagram Generator

### Identity

- Route: `/general/diagram`.
- Source: `webui/src/app/(authenticated)/general/diagram/page.tsx` (server component; wraps a client component in `ToolSessions`).
- Route group: `(authenticated)`. The real URL is `/general/diagram`.
- Component: `webui/src/features/utilities/diagram/components/pages/DiagramPage.tsx` (client).

### Purpose

Turn a plain-words description into a Mermaid or Draw.io diagram that the person can draw, edit and download.

### Layout regions

1. Page header: title and description, with the draft status control (**DraftStatus**) on the right.
2. Form side: example buttons, the format tabs, the instruction field, the details field, the optional own-code section, the sample disclosure, the AI note, the start-over button and the submit row.
3. Result side: the drawn diagram card, the change box, the AI message card, the code card (with download, earlier versions and code editor).
4. Empty state (on the result side when nothing is drawn).

### On-screen text

Header and shell (source `DiagramPage.tsx`, `ExplainerPageShell`):

- Title: **Diagram Generator**.
- Description: **Describe a process or system in plain words and get a diagram you can edit and download.**
- Busy label: **Drawing your <Mermaid or Draw.io> diagram…**.

Example buttons (`DiagramPage.tsx`, group label **Load an example**):

- Label text **Examples:**, buttons **Flowchart**, **Sequence**, **Mind map**.
- Example texts used:
  - Flowchart: instruction **Flowchart of the login flow**.
  - Sequence: instruction **Sequence diagram of an online card payment**.
  - Mind map: instruction **Mind map of how to prepare for a job interview**.

Format (`DiagramPage.tsx`):

- Group label **Format** and tab list aria-label **Diagram format**. Tabs **Mermaid** and **Draw.io**.
- Hint under the tabs: **Quick text-based diagrams for docs and READMEs.** (Mermaid) or **Shapes you can drag around in the draw.io editor.** (Draw.io).

Fields:

- Instruction label: **What should the diagram show?** when nothing is drawn, or **What should change?** when a diagram exists. Placeholder **e.g. Flowchart of the login flow**.
- Details label: **Details (optional)**. Placeholder **Who is involved, the steps, the decisions…**.
- Optional code section: **Start from your own code**. Field label **Mermaid code (optional)** or **Draw.io code (optional)**. Placeholders **Paste Mermaid code to change it…** or **Paste Draw.io XML to change it…**. Hint **Each run changes this code. New diagrams are filled in here.**

Sample disclosure (shown when nothing is drawn):

- Summary **See what the code looks like**.
- Text **A sample written by hand, not by the AI. Generated diagrams come back as code like this, which you can draw, edit and download.**
- Sample file name `login.mmd`.

Notes and buttons:

- AI note: **AI-generated. Your instruction, details and diagram code are sent to the AI model.**
- Start-over button: **Start a new diagram**.
- Submit button: **Generate diagram** (nothing drawn), **Update diagram** (a diagram exists), pending **Drawing…**.
- Earlier versions picker: label **Earlier Mermaid versions** or **Earlier Draw.io versions**, placeholder **Show an earlier diagram…**. Each item shows the date and time and the first 40 characters of the instruction that made it.

Result side (`DiagramResult.tsx`, `ChangeRequest.tsx`, `CodeEditor.tsx`, `RenderError.tsx`, `MermaidPreview.tsx`, `DrawioEditor.tsx`):

- Empty result: title **No diagram yet**; text **Say what to draw, for example "Flowchart of the login flow", and generate. Or pick an example.**
- Change box: label **What should change?**, placeholder **e.g. Make it left to right, and add a step for two-factor codes**, hint **AI-generated. Sends this request, the current code and your details to the AI model. Ctrl+Enter to send.**, button **Update diagram**.
- AI message card: **AI-generated. Check the diagram before you rely on it.**
- Code card heading: **Mermaid code** or **Draw.io code**. Download button **Download .mmd** or **Download .drawio**.
- Code editor: summary **Edit the code yourself**, aria-label **Diagram code**, button **Redraw**.
- Render error (Mermaid or Draw.io): heading **This diagram could not be drawn**, details summary **Technical details**, button **Fix with AI**.
- Mermaid drawing: **Rendering diagram…** while drawing; **Nothing to render yet.** when empty.
- Draw.io XML problem: summary **The Draw.io code is incomplete or broken.**; detail **The code has no <mxfile> or <mxGraphModel> element.**
- Draw.io editor: **Expand**; hint **Your edits are kept as you work. Save adds a version. Needs internet (diagrams.net).**; iframe titles **Draw.io editor** and **Draw.io editor (expanded)**.

Mermaid plain explanations (`lib/code.ts`):

- **The first line must name the diagram type, for example "flowchart TD" or "sequenceDiagram".**
- **Mermaid could not read the code near line <n>.**
- **Mermaid could not read this code.**

Errors from the form and the action:

- **Instruction is required**; **Keep the instruction under 2,000 characters**; **Keep the context under 2,000 characters**.
- **The code is too long to send. Start a new diagram.**; **The diagram is too large to send. Start a new diagram.**
- **The diagram could not be generated. <reason>** (from `actions/generate.ts`).

Draft status (`DraftStatus.tsx`, shared):

- **Saving…**, **Saved to your account**, **Saved on this device only**, **Draft saved locally**, **Session draft**, **Local draft**, **Not saved. Retrying**.
- Reset: **Reset to defaults**, then **Tap again to reset**. Clear: **Clear this diagram** (inside a session) or **Clear saved draft**, with **Tap again to clear**.

### States

- **Empty:** **No diagram yet** with the example sentence. The example buttons give a starting point.
- **Loading:** the progress box names the format, **Drawing your Mermaid diagram…**; the form stays visible and disabled; **Stop waiting** is offered.
- **Error:** the message appears under the form (for a request) or inside the render box (for a drawing problem). Typed words are kept. After a failed change request, the words stay in the change box for a retry.
- **Success:** the drawn diagram, the message, the code card with **Download**, the change box, and the history picker.

### Actions

- **Generate diagram / Update diagram:** sends the form. Costs one AI request. No confirm.
- **Examples:** clears the result and fills the fields. No confirm, but it replaces the current instruction and details.
- **Start a new diagram:** clears the code fields and the result. No confirm; earlier versions stay in the history.
- **Fix with AI:** sends the render error and the code for a repair. Costs one AI request.
- **What should change? / Update diagram:** sends one change with the current code.
- **Redraw:** draws the hand-edited code. No AI call.
- **Download:** saves the code file. No confirm.
- **Expand:** opens the Draw.io editor full screen. **Save** in the editor adds a version.

### Data on this page

See `data.md`: the draft, the history and the session record.
