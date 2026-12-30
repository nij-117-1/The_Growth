# 154 Chat and built-in agents (/chat/agents)

Goal: a person opens Chat, picks an agent, and gets an answer. Achieving it: Partly. The page looks ready even when the agent has no model. Then the example prompts and the start form appear to work, but a message cannot be answered. The only hint was faint footer text: "Sent to No model set."

## What was wrong
- With no model set (the QA account, and any new account without one), the example prompts and the start form were live. Sending from them could not succeed.
- The composer footer read "Sent to No model set." like a bug, and gave no route to fix it.
- Typed text enabled Send, so the user found out only after sending.
- Dev console: "two children with the same key" for `builtin-assistant` on load (not fixed, see below).

## What changed
- New chat with no model: a setup card, "Set a model to start chatting", with an "Open AI settings" button (`/settings/ai`). The example prompts and start form are hidden, because nothing could answer them.
- Existing chat with no model: the example prompts are hidden. The composer keeps the draft and Send stays disabled. The placeholder says "Set a model to start chatting". The note says why and links to AI settings.
- `components/chat/chat-model.ts`: `NO_MODEL_LABEL` and `isNoModel`, used by the server agent list and the chat screens. `chat-model.test.ts` (node:test) passes.
- `ChatWorkspace` has the "Adopted design" comment. The difference is the setup step and the disabled composer with a reason.
- `test_setup/e2e/specs/chat-agents.spec.ts`: two tests updated to the new screen (setup step, and draft kept with Send disabled).
- Unchanged: props, saved data, agent picker, history, memory, branching, export, canvas.

## Verified
- Type check: no errors in `agent-builder` or the chat folder. The only errors are stale generated `.next` types that still reference the removed brain-dump routes.
- Screenshots before and after, light and dark, at 1366 and 390: no sideways overflow.
- Interaction (script): Send disabled with text typed; draft kept after reload; setup button 324x44 on phone; footer link 44px on phone.
- Spec on the QA server: 4 of 5 passed in the last run. The composer test sometimes could not find the message box within 20 s during dev rebuilds, and passed on other runs. The other failure was the known sign-in redirect flake.

## Not verified
- Filled states: transcripts, results, regenerate, branch and copy. The QA account has no model and the keys are dummy, and I did not seed Mastra memory.
- Any send with a real model, so the success path is not checked.
- Screen reader and full keyboard walk-through.
- Duplicate key warning: it fires on load for `builtin-assistant`, but I could not find the list that has the duplicate. The picker shows each agent once. Not root-caused.
- Empty existing chat with no model shows the footer note, not the setup card. Its text still says "Ask a question or give it a task to begin."

## Shared requests
None.

## Other observations (not mine)
- `features/settings/appearance.tsx` has a JSX parse error (another app, in progress). It caused a build-error overlay on some QA captures.
- QA data: my runs created several "New conversation" threads in qa154.

## Open decisions for the owner
- Show the setup card in an empty existing chat too (currently footer only).
- White text on the brand green (already raised in 001) also shows on the setup button.
