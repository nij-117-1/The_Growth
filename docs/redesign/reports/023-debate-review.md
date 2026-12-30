# 023 Debate review (/communicate/debate)

Goal: run the screen-fix review on the adopted design (2026-12-30), fix what fails without changing the design, and fix the spec's parallel-worker failures. Status: partial. Review fixes are done; the brand-green contrast needs the owner.

## What was wrong
- Opponent turns did not say they were AI-written ("Victor Hale · Against").
- Brand green text on a pale tint: "Your opponent asks" and "Try adding" at 2.77:1.
- Persona badges "Against" (red text on red tint) at 3.3:1.
- Speaker name and Listen on the tinted "You" bubble at 4.4:1.
- Every Listen button had the same name, "Read argument aloud".
- Solo "Add statement" mode: the visible text "Send" was not in the accessible name "Add For statement" (WCAG 2.5.3).
- Escape from the persona editor dropped focus to the top of the page.
- The "End & judge" confirm did not say the arguments go to the model.
- Spec: seven tests share one account (e2e050) and run in parallel.

## What changed
- DebatePage.tsx: opponent lines read "<name> · Against · AI-generated". Only new messages change; stored logs keep their format.
- DebateBoard.tsx: darker speaker name; Listen names the speaker; "Your opponent asks (AI-written)" in foreground text; judge confirm names the model.
- CoachCard.tsx: "Try adding" in foreground text.
- PersonaCard.tsx: badge text in foreground on its tint; Edit button ref; closing the editor returns focus to Edit.
- DebateComposer.tsx: visible send text is "Add", "Generate" or "Send", matching the label.
- test_setup/e2e/specs/communicate-debate.spec.ts: `test.describe.configure({ mode: "serial" })`.
- The adopted layout, tabs, match header and scoreboard are unchanged.

## Verified
- `npx tsc --noEmit -p .` in webui: 0 errors.
- Scripted audit (contrast per text node, focus ring per Tab stop, accessible names, phone target sizes) on setup, mid-debate and judged states, at 1366 and 390, light and dark. Debate's own text passes now, apart from the brand-green items below. No sideways overflow.
- Keyboard: Tab reaches every control with a visible focus ring; the opponent panel opens with Enter; the persona editor opens, Escape closes it and focus returns to Edit; Options toggles aria-expanded.
- Accessibility tree: one h1, h2 topic, named inputs and selects, a status region for "Your turn".
- Screenshots at both widths, light and dark, with fake data: mid-debate, judged, and setup (checked by eye).
- Spec: 7 of 7 passed twice with 4 workers on the settled server.
- Account: the spec without the serial line also passed 7 of 7 twice (throwaway copy, deleted). The earlier failures came while the dev server recompiled. Serial mode stays as a safeguard. I did not confirm the shared account as the cause.

## Not verified
- Real AI replies, Sharpen, Suggest, judge and coach: QA has dummy keys. Filled states use fake stored data. The AI error state was not captured.
- Real screen-reader speech (I checked the accessibility tree only).
- Both-side mode composer and the verdict's keyboard walk.
- Reduced-motion setting in the OS.
- record.test.ts and actions/index.test.ts fail under the plain jiti command (the `@/` alias does not resolve; one also imports server-only). I did not change them.

## Still failing
- White text on brand green (--primary, about 3.05:1): "Start debate", "Send", "Generate", "Get the opponent's reply", and the "New debate" button in the shared switcher.
- Shared, not touched: sidebar group labels (4.2:1), avatar "Q" (3.05:1), session count badge (3.6:1), "Ctrl / ⌘ / Enter" hint (3.6:1). Gradient "Growth" logo is a false positive.
- Desktop small targets under 44px in the shared navigation. Phone targets in Debate are 44px or more.

## Shared requests
1. ToolSessions: count badge and "New debate" button contrast (brand colour, see above).
2. FormActions: keyboard hint colour.
3. Sidebar: group labels at 65% opacity.
4. Spec account: I did not move the spec to qa023. The real test server seeds only manifest users, and qa023 is not one of them. The manifest is generated (scripts/make-manifest.mjs), so per-test accounts need a manifest change. Left for the owner.

## Open decisions for the owner
- Darken --primary in globals.css to fix white-on-green across the app, or accept 3.05:1 on buttons. The same question is open from 001.
- Keep the "AI-generated" tag on opponent lines (added here).

## Resolved: brand green contrast (owner approved)

Changed token values only in `webui/src/app/globals.css`. No component code changed. This changes the brand green across the whole app (buttons, rings, sidebar active state, chart and topic colours), not just Debate.

- Light `--primary`: `oklch(0.6487 0.1538 150.3071)` changed to `oklch(0.5300 0.1450 150.3071)`. White text on it: 3.05:1 before, 4.94:1 after. The same green moved in `--ring`, `--chart-1`, `--sidebar-primary` and `--sidebar-ring`. The focus ring against the light page: 2.89:1 before, 4.71:1 after.
- Dark `--primary` kept at `oklch(0.6487 0.1538 150.3071)` (it reads well on dark surfaces). Its text changed from white (3.05:1) to the dark page colour `oklch(0.2303 0.0125 264.2926)` (5.54:1). Applied to `--primary-foreground` and `--sidebar-primary-foreground`. Dark buttons now have dark text, which is a visible change.
- Not changed: the Quest theme overrides (their own primary), and the disabled style (`opacity-50` on buttons, which WCAG exempts).

Checks:
- `npx tsc --noEmit -p .` in `webui`: exit 0, no output.
- Screenshots `debate-contrast-desktop-light.png` and `debate-contrast-desktop-dark.png` (qa023, /communicate/debate, setup state): "Start debate" is readable in both. Sideways overflow 0 at desktop and phone, no console errors.
- Measured with `/tmp/opencode/qa/work/contrast023.mjs` (OKLCH to sRGB, WCAG relative luminance).

Not checked: "Send", "Generate", "Get the opponent's reply", the shared "New debate" button and the session badge on their own screens (same token, so they should now pass). Focus on the mid-debate and judged states was not re-captured. Real screen-reader or OS reduced-motion behaviour was not checked.

## QA data
- Account qa023 holds fake debate states written to /tmp/opencode/qa/data/user-data/qa023/sessions-practice.debate.json. The last state written is an empty session.
- Scripts are in /tmp/opencode/qa/work/qa023/ (audit.mjs, kb.mjs, seed-debate.cjs).
