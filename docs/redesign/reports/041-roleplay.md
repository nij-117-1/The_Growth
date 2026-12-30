# 041 Language Roleplay

Route: /linguistic/roleplay (Roles sub-page: /linguistic/roleplay/roles). /linguistic/language-tester/roleplay only redirects here.

## Goal
A learner practises a real conversation in their target language, gets a coach note on each line, and can see whether they are improving. Today's page: Partly. The chat and coach notes work well, and the phone layout is good. On desktop the scene form filled the left column and the chat was squeezed under a repeated scene card.

## What was wrong
- Desktop: the first thing seen was a long form (scene, AI box, raw character text, level, extras). The chat, where the work happens, was lower and shorter than it should be on a 1366 x 768 window.
- The raw "Who you are talking to" system prompt was shown in full, with no way to see the character at a glance.
- Nothing showed progress across a chat. The coach scores were only visible one reply at a time.
- Roles: the empty state gave only a sentence of advice, and on phones it was hidden behind the list tab. Saved personas did not show their goal.

## What changed
- Desktop (1024 and up): the chat is the main column and fills the window height, so the composer stays in view. Scene settings are a side panel (FeaturePage aside). Below about 896px the panel moves under the chat.
- The AI "describe your own" box and the character text are behind disclosures. The character row shows a one-line preview.
- Progress line from the coach notes ("3 lines · average fluency 8/10", or "waiting for coach notes"), in the scene card and under the phone goal strip. Pure logic in lib/progress.ts.
- Roles: empty state shows two example ideas as "Draft with AI: …" buttons (AI-labelled, nothing saved until the learner saves). Saved personas show "Goal: …" and the character text without the goal line (lib/scene.ts characterFrom).
- Adopted design comment added at the top of RoleplayPage.tsx.
- Unchanged: all props, storage keys, server actions, the phone sheet, the copy, undo, redo and restart features.

## Verified
- Unit tests (node:test): progress.test.ts (6, new), scene.test.ts (7, one new test), input, mistake, scenarios, signatures: all pass.
- TypeScript: npx tsc --noEmit reports no errors.
- Screenshots on QA (fake data in qa041): desktop 1366 and phone 390, light and dark; desktop empty and filled; phone filled, empty, and the scene sheet; roles desktop and phone (empty and saved); tablet 1024. No sideways overflow in the app at 1366 or 390.
- Playwright (linguistic-roleplay, linguistic-roleplay-roles, linguistic-language-tester-roleplay specs updated for the new labels and layout): all pass. One roles test is skipped because the account has saved personas, so the empty state was checked by screenshot only.

## Not verified
- Filled results with a real model: QA has no model keys, so the AI success and error text is from fake stored data, not a live reply.
- Keyboard walk-through and screen reader on the new disclosures.
- Tablet 768 to 1023 is usable but the scene settings sit below the chat and need a scroll.
- Contrast of the primary-green buttons (see the foundation report's open decision).

## Shared requests
- Global navbar (features/navigation): at 1024px the right-hand action group overflows by 27px, which causes sideways scrolling on every app at that width. Not mine to change.
- webui/src/features/linguistic/roleplay/lib/roles-store.test.ts cannot run with the plain jiti command ("server-only" not found). Known issue from the brief.

## Open decisions for the owner
- Should the character speak first? That would need one model call when a scene loads (a new server path). Not built.
- Should coach "try saying" phrases be shown as tap-to-fill? The coach suggestions are English advice, not target-language lines, so this needs a new field in the coach schema. Not built.
- PROGRESS.md is unchanged: the line stays [~] 041 for the lead to update.
- QA data: qa041 has fake chat history and no saved personas, left in the QA data folder only.
