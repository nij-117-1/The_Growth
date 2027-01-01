# Diagram Generator: requirements

Status key: Built (code does it and the check was read), Partial, Not built, Unknown.

## Functional

- **DIAGRAM-FR-01** Built. A person can describe a diagram in words and get Mermaid code drawn in the page.
  - Acceptance: with instruction **Flowchart of the login flow** on the Mermaid tab, **Generate diagram** shows a drawn diagram and a **Mermaid code** card.
  - Source: `webui/src/features/utilities/diagram/components/pages/DiagramPage.tsx`; `actions/generate.ts`; `components/results/MermaidPreview.tsx`.
- **DIAGRAM-FR-02** Built. A person can get a Draw.io diagram and edit it in the embedded editor.
  - Acceptance: on the Draw.io tab, the **Draw.io editor** iframe loads with the generated XML.
  - Source: `components/results/DrawioEditor.tsx`; `components/results/DiagramResult.tsx`.
- **DIAGRAM-FR-03** Built. An empty instruction is refused, with a message.
  - Acceptance: pressing **Generate diagram** with no instruction shows **Instruction is required** and sends no request.
  - Source: `types/index.ts` (`DiagramFormSchema`, `instruction`).
- **DIAGRAM-FR-04** Built. A person can ask for a change to the current diagram in one sentence.
  - Acceptance: typing in **What should change?** and pressing **Update diagram** replaces the code; the words clear only after success.
  - Source: `components/results/ChangeRequest.tsx`; `DiagramPage.tsx` (`submitChange`).
- **DIAGRAM-FR-05** Built. A person can edit the code by hand and redraw it without the AI.
  - Acceptance: editing under **Edit the code yourself** and pressing **Redraw** redraws the diagram; no model call is made.
  - Source: `components/results/CodeEditor.tsx`.
- **DIAGRAM-FR-06** Built. A render error can be sent back to the AI for a repair.
  - Acceptance: a broken Mermaid code shows **This diagram could not be drawn** and **Fix with AI**; pressing it sends the error as `render_error`.
  - Source: `components/results/RenderError.tsx`; `MermaidPreview.tsx`; `DiagramPage.tsx` (`onFix`).
- **DIAGRAM-FR-07** Built. Draw.io XML without a diagram root is caught before drawing.
  - Acceptance: XML with no `<mxfile>` or `<mxGraphModel>` shows **The Draw.io code is incomplete or broken.** and **Fix with AI**.
  - Source: `lib/code.ts` (`drawioShapeError`); `DiagramResult.tsx`.
- **DIAGRAM-FR-08** Built. Earlier versions can be restored for the current format, up to 20 kept.
  - Acceptance: after three generations, the picker **Earlier Mermaid versions** lists earlier ones; the Draw.io tab does not list Mermaid versions.
  - Source: `lib/history.ts` (`MAX_VERSIONS = 20`); `DiagramPage.tsx` (`formatVersions`).
- **DIAGRAM-FR-09** Built. Work survives a reload: the form and the last result are restored.
  - Acceptance: after a reload, the instruction, details, format and diagram are back.
  - Source: `learning/explainer/hooks/usePersistedForm.ts`; `DiagramPage.tsx` (`STORAGE_KEY`).
- **DIAGRAM-FR-10** Built. A result can be downloaded as a file.
  - Acceptance: **Download .mmd** (Mermaid) or **Download .drawio** (Draw.io) saves the current code.
  - Source: `components/results/DiagramResult.tsx` (`downloadText`).
- **DIAGRAM-FR-11** Built. **Start a new diagram** clears the fields and the result, and keeps the history.
  - Acceptance: after pressing it, the code fields are empty and the history picker still lists earlier versions.
  - Source: `DiagramPage.tsx` (`handleStartNew`); `lib/history.ts`.
- **DIAGRAM-FR-12** Built. Each AI output is labelled as AI-generated, and the form says what is sent to the model.
  - Acceptance: the text **AI-generated. Check the diagram before you rely on it.** and the note **AI-generated. Your instruction, details and diagram code are sent to the AI model.** are shown.
  - Source: `components/results/DiagramResult.tsx`; `DiagramPage.tsx`.
- **DIAGRAM-FR-13** Built. Example buttons fill the instruction and details.
  - Acceptance: pressing **Sequence** fills **Sequence diagram of an online card payment** and its details.
  - Source: `DiagramPage.tsx` (`EXAMPLES`, `applyExample`).
- **DIAGRAM-FR-14** Built. The generate action only runs for a signed-in person, and applies a per-user AI request limit.
  - Acceptance: `getLlmForCurrentUser` calls the identity check and `aiCallLimiter`; too many requests show **You have made many AI requests in a short time. Wait a minute and try again.**
  - Source: `webui/src/features/ai/lib/llm.ts`.
- **DIAGRAM-FR-15** Partial. The Mermaid drawing and the Draw.io editor work without the server.
  - Acceptance: with the network off, Mermaid drawing still works; the Draw.io editor does not load.
  - Source: `MermaidPreview.tsx` (local `mermaid` package); `DrawioEditor.tsx` (`https://embed.diagrams.net`, which needs internet).
  - Why Partial: the Draw.io half needs the internet; not run.
- **DIAGRAM-FR-16** Built. Saves in the Draw.io editor add a history version; autosaves do not.
  - Acceptance: a **Save** adds one version labelled **Edited by hand**; autosave changes the code without adding a version.
  - Source: `DiagramPage.tsx` (`handleDrawioSave`).

## Non-functional

- **DIAGRAM-NFR-01** Built. Touch targets are 44px on phones and `lg` and down.
  - Acceptance: buttons and triggers carry `h-11` up to `lg`.
  - Source: `DiagramPage.tsx`; `webui/src/app/(authenticated)/general/layout.tsx` (`TOUCH_SIZES`).
- **DIAGRAM-NFR-02** Built. Fields keep 16px text on phones so iOS does not zoom on focus.
  - Acceptance: code editor text is `text-base` below `lg`.
  - Source: `components/results/CodeEditor.tsx`; `general/layout.tsx`.
- **DIAGRAM-NFR-03** Built. Language: the interface text is English.
  - Acceptance: visible strings in the component files are English.
  - Source: the component files.
- **DIAGRAM-NFR-04** Built. Length limits are checked before sending: instruction and details 2,000 characters; Mermaid code 60,000; Draw.io XML 100,000.
  - Acceptance: a longer value shows the message from `DiagramFormSchema`.
  - Source: `types/index.ts`.
- **DIAGRAM-NFR-05** Unknown. Retention of data sent to the AI model provider is not in this app's control and no period is stated in the code.
  - Acceptance: a written statement from the configured model provider. Not checked here.
  - Source: none in the repository.
