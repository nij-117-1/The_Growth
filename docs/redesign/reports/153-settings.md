# 153 Settings: /settings/account, /settings/ai, /settings/quest

Status: done for the redesign and the four settings specs; a keyboard and screen-reader walk-through is not done (see Not verified).

## Goal
Settings should answer one question quickly: "Is my account safe, is AI ready to use, and is Quest on?" The person comes here to finish a setup step (add a model, set a default) or to change a password, then leave.

## Is it achieving it: Partly
- Today the AI setup state is hidden. You only learn that no default model is set by opening the AI tab and reading the defaults.
- The AI page is long: profiles, then two speech cards with four fields each, about 2,000px on a phone before the page ends.
- Account puts Password and Sessions above Appearance, so a theme choice is the last thing on the page.
- The Quest tab does not say whether Quest is on.

## What was wrong
- No status at a glance; the AI setup gap is only visible inside the AI tab.
- Speech (two forms) was always open, pushing the page length up on phones.
- Appearance sat at the bottom, below security actions it has nothing to do with.
- Appearance used a fake heading (an `aria-hidden` paragraph), so screen readers did not get a heading.

## What changed
- Tabs show status: AI and speech gets a green dot with "Set up" when no default complex model exists; Quest mode shows "On" or "Off". On phones the words are visually hidden to keep the tabs on one line; the dot and status stay.
- Settings layout reads profiles and Quest state on the server and passes only the two statuses down (`settings/layout.tsx`).
- AI page: a setup line above the profiles ("Default complex model: X. Default light model: Y." or what to do next), plus a note that text goes to the profile's endpoint and keys are stored encrypted and never shown again.
- AI page: Speech is a collapsed section with a summary ("Not set. Uses your default profile."). It opens by itself when speech is configured.
- Account: Appearance moved above Password and Sessions. It now has a real `h2`, a role `group`, and a note that the choice is saved in this browser.
- New pure logic: `features/settings/lib/setup-status.ts` (+ `setup-status.test.ts`, 6 tests, pass).
- Unchanged behaviour: all forms, actions, and the shared profile and speech components. Nothing removed.
- Quest page itself is unchanged (see Shared requests).

## Verified
- Screenshots at 1366 and 390, light and dark, before and after, on qa153: no sideways page overflow, no console errors.
- Filled state: created two fake profiles (light and complex) through the UI, set both defaults; the setup line reads "Default complex model: QA Deep thinker. Default light model: QA Fast drafts.", and the tab mark disappears.
- Empty state and the setup line were checked on screen.
- Tab bar on phone: an earlier version scrolled sideways inside the nav; fixed (no overflow now) and re-checked.
- Type check: `npx tsc --noEmit -p .` has 12 errors overall; none in the settings folders.
- Unit test: `node -e "require('jiti')(process.cwd())('./src/features/settings/lib/setup-status.test.ts')"`, 6 of 6 pass.

## Not verified
- Playwright, four settings specs (24 tests), chromium, QA server: 21 passed on the first run. Three failed and were then fixed or rerun:
  - Speech test: the section is now collapsed, so the spec opens it first (spec updated). Passes.
  - Quest reload test: the switch updates optimistically, so the reload could beat the save. Spec now waits for network idle before reloading and before its cleanup navigation. Passes.
  - Password rules test: sign-in timed out at /login (environment flake). Passes on rerun.
  - The `settings.spec.ts` and `settings-account.spec.ts` tab and Appearance tests pass with the new markup.
- Keyboard walk-through, screen reader, and focus order after the reorder.
- Quest toggle: the tab's On/Off mark may stay stale until the page is revisited (see Shared requests). The save already revalidates the layout, so this is only the client-side optimistic state.
- Contrast of the new "Set up" text and dot against the card background (not measured).
- Speech forms when opened and filled (not configured in QA; the spec only checks that they render).

## Shared requests
1. Navigation label (`features/navigation`, NavLocationLabel and its page map): on a phone the top bar reads "Settings · Account and sec…" for /settings/account. Shorten the page label to "Account" (and "Quest mode" / "AI and speech" for the others). Not edited: shared.
2. `features/ai/components/profiles-manager.tsx` (shared): the empty state is a blank card with one sentence. Suggest a clearer empty state with an example (for example "Fast drafts · light · your model name"). Its phone buttons are already 44px.
3. `features/activity-log/components/QuestSettingsForm.tsx` (shared, used only by the Quest page): after a toggle, call `router.refresh()` so the Quest tab mark updates without leaving the page.
4. `features/ai/components/speech-settings.tsx`: each card has 4 fields and a Save row; fine on phones now that it is collapsed. No change requested.

## Open decision for the owner
- The Quest mark "Off" in the tab is new. Keep it (quick status) or hide it and show only when Quest is on?
- The "Set up" mark uses the primary green dot. Confirm the brand green is acceptable for a status mark (see the open contrast decision in 001).
