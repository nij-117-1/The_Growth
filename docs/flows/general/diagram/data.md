# Diagram Generator: data

## Stored records

### 1. Draft (the form and the last result)

- **Name:** the draft of the page, stored under the key `tools.diagram.generate.v2`.
- **Storage:** the active tool session on the server (inside `ToolSessions`), so it follows the signed-in person to any device. If the server session is not available, the browser's local storage on that device is used instead.
- **Server file:** the session file for this tool in the app data folder (`<user-data folder>/<username>/sessions-tools.diagram.json`). The user-data folder is `USER_DATA_DIR` if set, otherwise `DATA_DIR/user-data`.
- **Owner key:** the signed-in username (from `validateIdentity`). The session id is set by the session bar: the first session is `main`.
- **Write frequency:** debounced on each change to the form, and again when the result changes. Written one request at a time, in order.

Fields of the draft:

- **form:** the form values, described in section 2 below.
- **result:** the last result or nothing. Its fields are in section 3.

### 2. Form values

Each field: name, type, meaning to the person, required or optional, allowed values, who sets it.

- **format**: text. The tab the person is on. Allowed `mermaid` or `drawio`. Default `mermaid`. Set by the person (tab).
- **instruction**: text. What to draw or change (label **What should the diagram show?** or **What should change?**). Required; 1 to 2,000 characters after trimming. Set by the person.
- **context**: text. Background for the diagram (label **Details (optional)**). Optional; up to 2,000 characters. Default empty. Set by the person.
- **existing_mermaid**: text. The Mermaid code the diagram is based on. Optional; up to 60,000 characters. Set by the person (optional code field) or by the app (after a run). Default empty.
- **existing_drawio**: text. The Draw.io XML the diagram is based on. Optional; up to 100,000 characters. Set by the person or by the app. Default empty.

### 3. Result

- **message**: text. The short explanation from the AI model. Set by the model. May be empty.
- **code**: text. The diagram code (Mermaid text or Draw.io XML). Set by the model, then by the person when they edit it. Code fences are removed by the app.
- **format**: text. `mermaid` or `drawio`. Set by the app.
- **status**: text. Always `success` from the app. Default `success`.

### 4. Version history

- **Name:** the history list, stored under the key `tools.diagram.history.v1`.
- **Storage:** the same storage as the draft (server session, or this device's local storage if no session is available).
- **Owner key:** as for the draft.
- **Write frequency:** on each new version. A version is added after a generated result, after a change, and after a manual **Save** in the Draw.io editor. Autosave does not add a version.
- **Maximum:** 20 versions. The oldest are dropped. A new version equal to the latest one is not added.

Fields of one version:

- **code**: text. The diagram code at that point. Required.
- **format**: text. `mermaid` or `drawio`. Required.
- **savedAt**: text, ISO date and time. Required. Set by the app.
- **label**: text, optional, up to 80 characters. The instruction that made it, or **Edited by hand** for a manual Draw.io save. Missing on versions saved before the label was added.

### 5. Session record (shared store)

Each tool session, in the session file above:

- **id**: text, up to 40 letters, digits, `-` or `_`. Set by the app.
- **name**: text. A name the person gives, or the default name.
- **createdAt** and **updatedAt**: text, ISO date and time. Set by the app.
- **masterSubjectId**: text, optional. Only set for learning tools. Not set for this app.
- **data**: a set of key and value text pairs per session (the draft and the history above).

Limits from `webui/src/features/sessions/lib/session-repo.ts`: 100 sessions per tool, 2 MB per value, 8 MB per session, key names up to 200 characters.

## Example record

This is an **Example** draft with made-up values.

```
form:
  format: "mermaid"
  instruction: "Flowchart of a returns process"
  context: "Customer asks for a refund, a staff member checks the receipt."
  existing_mermaid: "flowchart TD ..."
  existing_drawio: ""
result:
  message: "Added a step for the receipt check."
  code: "flowchart TD ..."
  format: "mermaid"
  status: "success"
```

## What is sent out

- **To the AI model** (from the server): the instruction, the details, the current code (if any) and the render error (for **Fix with AI**). Empty parts are sent as "Not provided". Nothing else from the draft is sent.
- **To diagrams.net** (from the browser, Draw.io tab only): the diagram XML is loaded into the embedded editor at `https://embed.diagrams.net`. Saves and autosaves come back to the app. The page text says **Needs internet (diagrams.net).**
- **To nobody else:** the Mermaid drawing runs in the browser with no outside call.

## Lifecycle

- **Created:** the draft on the first change to the form; a history version after the first result.
- **Changed:** on every form change (draft), every result or change request (draft and history).
- **Deleted:**
  - **Clear saved draft** (or **Clear this diagram** inside a session) removes the draft. It asks the person to **Tap again to clear**.
  - **Reset to defaults** (tap twice) returns the form to the defaults. It does not clear the history.
  - **Start a new diagram** clears the code fields and the result, but keeps the history.
  - Deleting a session removes its data (from the session bar).
- **Exported:** **Download .mmd** or **Download .drawio** saves the current code file. The history is not exported.
- **Old records:** a history version stays until 20 newer ones push it out. Drafts from before the session store are moved to the server the first time they are saved (as the shared session code does for the first session).

## Links to other apps' data

None. This app reads and writes only its own keys.

## Open questions

- The exact file name of the session record follows the code pattern `sessions-<toolId>.json` (read from `session-repo.ts`). It was not opened on a real account, and no real data was read.
