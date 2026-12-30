# 138 Diagram Generator (/general/diagram)

Goal: describe a process in words, get a Mermaid or Draw.io diagram you can see, change by words, and download.

## What was wrong
- The page opened on a session list, so the first screen was not the tool.
- The start state was a form beside an empty "No diagram yet" card. No example of the output was shown.
- After a diagram existed, the only way to change it by words was the form, and the form sat in a separate column. Format tabs and earlier versions were also only in the form.

## What changed
- Opens straight on the last diagram session (the session list is no longer the first screen). The session switcher in the title bar still lists and switches sessions; "New diagram" starts a fresh one.
- Workspace layout (`ExplainerPageShell layout="workspace"`): the form is one centred column at the start; once a diagram exists the diagram fills the screen.
- New "What should change?" box under the diagram (`components/results/ChangeRequest.tsx`). Each request edits the current code. The text is kept on failure and cleared on success. The box says it is AI-generated and what is sent.
- Earlier versions picker moved to the code card when a diagram exists (still in the form at the start).
- Start state: "See what the code looks like" shows a hand-written sample, labelled as not from the AI.
- The "Adopted design" comment is at the top of `DiagramPage`.

## Removed or moved (plain)
- The session list as the first screen: removed from the route. It is still reachable from the session switcher.
- Format tabs and the form: once a diagram exists the form is hidden. To switch between Mermaid and Draw.io, start a new diagram. Before this change the tabs were always visible.
- "No diagram yet" card: no longer shown on the start screen (the start screen never showed it in workspace mode).
- Everything else is unchanged: examples, Draw.io editor, Mermaid zoom and export, "Edit the code yourself", "Fix with AI", download, history.

## Verified
- `npx tsc --noEmit -p .` in `webui/`: 0 errors across the project.
- Screenshots (QA account qa138), 1366 and 390, light and dark, start state and a seeded finished diagram: no sideways overflow, no console errors from this page.
- Playwright interaction script: composer visible, "Update diagram" disabled when empty, a failed request shows the AI-key message and keeps the typed text, earlier-versions picker present at both widths.
- Spec `test_setup/e2e/specs/general-diagram.spec.ts` updated to the new start flow. Last full run: 4 of 5 passed; the one failure was at sign-in. Run alone, "start state" passes. Earlier runs also had page-load and sign-in timeouts while the QA server was busy.

## Not verified
- Real AI generation and change requests (QA has dummy model keys). The finished state uses seeded fake data in qa138's session file.
- Draw.io with real content, the drag and zoom behaviour, "Earlier versions" restore, and Fix with AI.
- Keyboard walk-through, screen reader, reduced motion.
- Phone layout with a long diagram at 390 width beyond the first screen.
- No pure logic was added, so no new `*.test.ts`.

## Shared requests
None from this task.

Note (not this app): the QA desktop console showed a parse error in `features/utilities/charts/components/pages/ChartsPage.tsx` (line 357). It belongs to another agent's work in progress.

## Open decisions for the owner
- Should the session list stay as the first screen for people with many diagrams? It is now one click away in the switcher.
- Should format switching stay possible after a diagram exists (for example a small tab row above the result)?
- The hint says Ctrl+Enter to send. On Mac, Cmd+Enter also works, but the hint does not say so.
