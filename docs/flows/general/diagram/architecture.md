# Diagram Generator: architecture

## Parts

- **Page route** `webui/src/app/(authenticated)/general/diagram/page.tsx`: a server component. It sets the browser title and wraps the page in `ToolSessions` with the tool id `tools.diagram`, so the person's work is saved as a session.
- **DiagramPage** `webui/src/features/utilities/diagram/components/pages/DiagramPage.tsx` (client): the form (format tabs, instruction, details, optional own code, examples), the result area, the earlier-versions picker, and the change box. It uses `ExplainerPageShell` in its `workspace` layout.
- **DiagramResult** `.../components/results/DiagramResult.tsx` (client): shows the drawn diagram, the AI message, the code block with **Download**, the picker and the code editor.
- **MermaidPreview** `.../components/results/MermaidPreview.tsx` (client): loads the `mermaid` package in the browser on demand, draws the code into SVG, handles zoom and pan, and shows a render error with **Fix with AI**.
- **DrawioEditor** `.../components/results/DrawioEditor.tsx` (client): runs the diagrams.net editor in an iframe and talks to it with the embed JSON protocol (load, save, autosave, exit).
- **ChangeRequest** `.../components/results/ChangeRequest.tsx` (client): the **What should change?** box under a finished diagram. Sends one change request.
- **CodeEditor** and **RenderError** `.../components/results/CodeEditor.tsx` and `RenderError.tsx`: the hand-edit area and the error box.
- **generateDiagramAction** `.../actions/generate.ts` (Server Action, `"use server"`): checks the input, calls the AI model through `runStructured`, and returns a value.
- **Prompts and schema** `.../lib/prompts.ts`: the instructions for each format and the output schema (the model must return the code in one field and a short message in another).
- **Code helpers** `.../lib/code.ts`: removes code fences from the model's answer, checks the Draw.io XML has a diagram root, and turns a Mermaid error into a short plain sentence.
- **Version history** `.../lib/history.ts` (client hook `useDiagramHistory`): keeps up to 20 earlier versions.
- **Types** `.../types/index.ts`: the form schema (`DiagramFormSchema`), the action input (adds `render_error`), and the response.
- **Shared pieces**:
  - `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`: saves the form and the last result as a draft.
  - `webui/src/features/learning/explainer/hooks/useToolRequest.ts`: tracks the pending, error and success state.
  - `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx`, `DraftStatus.tsx`, `FormActions.tsx`, `OptionalFields`, `EmptyResult`, `fields.tsx`.
  - `webui/src/features/sessions/components/tool-sessions.tsx` and `.../lib/session-repo.ts`: the session bar and the server-side session store.

## Server and browser split

- **Browser:** the form, the drafts, the history list, the Mermaid drawing, the Draw.io iframe, downloads and the code editor.
- **Server:** the Server Action, which validates the input, calls the model and returns the code. The browser never calls the model.
- **Why it matters:** the model key and the model settings stay on the server. The Mermaid drawing and the Draw.io editor run in the browser, so the drawn result does not need the server again. The Draw.io editor sends the diagram to `embed.diagrams.net` from the browser.

## Request path

```
Generate / Update diagram / Fix with AI
  → DiagramPage (react-hook-form, DiagramFormSchema)
  → useToolRequest.execute → generateDiagramAction (server)
  → DiagramActionInputSchema.safeParse
  → getLlmForCurrentUser → validateIdentity (identity) + per-user AI limit
  → runStructured (sections: Instruction, Context, Existing code, Render error)
  → model returns the code and a short message (one forced tool call)
  → stripCodeFence → { message, code, format, status }
  → browser: set the code field, show the result, add a history version
  → MermaidPreview draws the code, or DrawioEditor loads the XML,
    or RenderError shows the problem
```

## Connections to other apps

- None of its data is read by another app, and it reads none from another app.
- It shares the tool-session store and the explainer hooks with other tools that use `ToolSessions`. Its saved work shows in the session bar of this page only.

## AI and external calls

- **AI model (server):** `runStructured` sends these labelled sections: **Instruction** (what to draw or change), **Context** (background, optional), **Existing code** (the current Mermaid or Draw.io code, optional) and **Render error** (only when the person asks for a fix). Empty sections are sent as "Not provided". The model returns the code and a message.
- **Temperature** is fixed in code at 0.4.
- **Draw.io embed (browser):** the diagram XML is loaded into an iframe from `https://embed.diagrams.net`. Saves and autosaves come back from the frame to the app. It needs internet.
- **Mermaid (browser):** drawn locally by the `mermaid` package, with no external call.
- **On failure:** the person sees **The diagram could not be generated.** followed by the reason. Examples of reasons: **The AI request failed. Check your model in Settings > AI, then try again.** and, for too many requests, **You have made many AI requests in a short time. Wait a minute and try again.**
- **Personal data:** the instruction, details and the diagram code are sent to the AI model. These may contain personal or business information. eu-compliance-review applies.
