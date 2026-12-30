# 155 Agent builder: my agents (/agent-builder/setup, +new, build, [agentId])

## Goal
The page where a person sees their agents, starts a new one, and gets into chat or editing. It should get them to a working agent with the fewest steps, on desktop and phone.

## Is it achieving it
Partly. The empty state was a clear one-sentence start, but its main button led to a page that did not exist. The filled list worked, but its create buttons were unclear and the phone buttons were too small.

## What was wrong
- "Build with AI" (the main action on the empty and filled list) linked to /agent-builder/setup/build, which had no route, so it returned 404. The DeckBuilder component was complete but never mounted.
- Root cause: .gitignore line 11 is `build/`, which also ignores webui/src/app/(authenticated)/agent-builder/setup/build/. The route exists on disk but cannot be committed (see Shared requests).
- On phones, the empty-state buttons "New persona" and "New agent" were squashed to about 22px tall (flex-1 inside a column flex).
- The create bar had three buttons of equal weight, so no single primary action.
- Personal agent cards showed no history. Shared cards already showed "You chatted ..."

## What changed
- New route setup/build/page.tsx: opens a new draft with ?idea=, or a saved agent with ?mine= (own agents only, scoped to the user), or ?agent= (shared, administrators only; others get 404). Keyed on the source so a save re-syncs it.
- setup/page.tsx: loads each personal agent's last chat, scoped to the user.
- agents-manager.tsx: Build with AI is the one primary button. New persona and New agent are outline. The empty-state rows are a grid on phones (44px). The phone create bar is a two-column grid with Build with AI across the top. Filter counts are readable on the selected pill. Adopted-design comment updated.
- personal/personal-agents.tsx: each card shows "You chatted <time>" or "You have not chatted with it yet".
- test_setup/e2e/specs/agent-builder-setup.spec.ts: one test added, "Build with AI opens the cards builder".
- Nothing removed. Chat, skills, duplicate, default, edit as cards, two-tap delete, search, filters, templates and the persona flow are all unchanged.

## What I verified
- tsc --noEmit -p webui: 0 errors across the project (run after my last webui edit).
- build-prefill.test.ts: 6 pass, 0 fail (unchanged logic).
- Playwright on qa155 (copies of the four setup specs signed in as qa155): 18 of 18 passed before the new test; the new test passed (7 of 7 in agent-builder-setup).
- Screens on the QA server (fake data, qa155): desktop 1366 and phone 390, light and dark, for the list (empty, filled), the build page, the AI error state and a saved agent opened as cards. No sideways overflow and no console errors on any shot.
- Build flow: idea carried into the input; AI error shows as a plain red sentence with the input kept; ?mine= loads the saved name with "All changes saved".
- Phone button height checked by eye on screenshots, not measured in code.

## What I did not verify
- Real AI drafting (QA has dummy keys): only the error path ran.
- Administrator view: qa155 is not an admin, so the New agent dropdown, "Who can use it", and ?agent= were not exercised.
- Saving changes to an existing agent through the cards builder (not clicked through).
- Keyboard focus order and a screen reader pass. No new motion was added.
- Last-chat line on personal cards with real chat threads: QA has none. It uses the same lookup as shared cards.
- Sticky bars in full-page screenshots overlap content. That is a capture artefact; I did not check real scrolling on a device.

## Shared requests
1. .gitignore line 11 `build/` hides the new webui/src/app/(authenticated)/agent-builder/setup/build/ route. Suggested fix: change it to `/build/` (root only), or add `!webui/src/app/**/build/`. Until this is done the route will not be committed. Shared file, so not edited here.
2. The repo specs sign in as e2e019 to e2e022, which do not exist on the QA server (QA has qa155, qa157, qa158). I ran copies of the specs signed in as qa155, in /tmp/opencode/qa/work/qa155/specs. The repo specs are unchanged except the one added test.
3. Playwright 1.66 expects Chromium build 1260, but only build 1200 is installed, so the shared shot.mjs and the specs fail to launch. My wrapper config sets executablePath to the installed headless shell.

## Open decisions for the owner
- Personal cards repeat the "Only you" badge on every card. Remove it, or keep it as a label?
- Should "Build with AI" also be the first action on the empty state for administrators with templates? Currently templates are a lower section.
