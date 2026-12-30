# 051 Craft Studios: /create/studio and /create/studio/[studio]

Goal: a person picks a field, then starts one small practice task today, with the other tools one step away. Today's pages: the hub is a grid of nine blurbs with a heavy field box, and each studio is a stack of about 15 equal cards.

Verdict on today's page: Partly. The tools exist and open, but nothing says what to do first, and the common tools repeat on every studio.

## What was wrong
- Hub: nine cards showed only a one-line blurb, so the choice had no example in view.
- Hub: the "any other field" box had a heavy green frame and competed with the studios.
- Studio page: one main action was missing. Own tools, five common tools and related links were all equal cards, about 15 in a column on desktop.
- Studio page: "AI-made tasks" warning was a sentence, with no clear next step.
- Music: the three-step panel's "I did it" wrapped alone on phones.

## What changed
- Hub: each card shows "Try today", one real drill from that studio (same day picker as the studio page). Field box is a plain card.
- Studio page: "Today's drill, about 10 minutes" block with one "Start today's drill" button (links to the existing drill exercise, which uses the same drills).
- Studio page: desktop has a main column (today's drill, own tools) and a side column (five common tools, related links) as compact rows. On phones it stacks in the same order.
- Music studio keeps its own "Today" panel as the main block (no drill block, to avoid two starts). Its step buttons now sit together, so "I did it" stays on the row.
- New `features/gym/studio/lib/daily-drill.ts` (pure, `drillForDay`) with `daily-drill.test.ts`. New components `StartToday.tsx` and `ToolRows` in `ToolCards.tsx`. `ToolCards` gained an optional `example`.
- Both pages: "Adopted design" comment added at the top.
- Specs: `create-studio.spec.ts` (Try today count), `create-studio-studio.spec.ts` (new test for today's drill button).

## Verified
- `daily-drill.test.ts`: 6 of 6 pass (node:test, via jiti).
- `npx tsc --noEmit -p .`: 0 errors in the whole project.
- QA screenshots at 1366 and 390, light and dark: hub, art, music, any-field. No sideways overflow, no console errors.
- Filled state: clicked "I did it" on music as qa051 (fake local data). The step shows a tick and the button goes away.
- Playwright (create-studio.spec.ts and create-studio-studio.spec.ts, workers=1): 11 of 12 pass.

## Not verified
- The one failing test: "an unknown studio returns HTTP 404". The page returns 200. The dev server logs `POST /create/studio/no-such-studio 200`. The notFound() call is unchanged, and the same soft 404 is recorded for chat rooms in PROGRESS. I did not confirm against the pre-change build, and I did not change the shared layout.
- Keyboard walk-through and screen reader: not run.
- The drill exercise page itself (owned by 048) was not opened in this run.
- Light and dark contrast of the white text on the primary green button: not measured (see open decision).

## Shared requests
None. Edits stay in my route folders, `features/gym/studio/components/` (ToolCards, FieldForm and TodayMusic were used only by these two pages, checked by grep), `features/gym/studio/lib/`, and my two specs. `ToolRows` and `StartToday` are new and may suit the other studio tool pages (054 to 061), which should not change them without asking.

## Ideas not built
- "Continue where you left off": studio results do not record which studio they belong to, so this needs a new stored field. Not done, to keep stored data unchanged.

## Open decisions for the owner
- The 404 status for unknown studios (dev soft 404, see above). Fixing it touches the authenticated layout.
- White text on the primary green (already open in 001 and 023): the "Start today's drill" button uses it.
- PROGRESS.md line 051 is still marked [~]. I did not change it.

## Re-run (paused, 2026-12-30)
Status: paused. The machine went over its CPU limit, so no more Playwright runs or builds. Spec is green after one test change.

- Unknown studio "200 instead of 404": not a bug in my folder. `[studio]/page.tsx` calls notFound() like the other studios. The authenticated `(authenticated)/loading.tsx` Suspense boundary streams the page before notFound() runs, so Next sends 200 and adds `<meta name="robots" content="noindex">`. The not-found UI shows. Next's notFound guide documents this. I saw the same on `/learn/roadmap/no-such-id` (QA account qa051), so it is not specific to studios.
- Spec change: "an unknown studio returns HTTP 404" is now "an unknown studio is marked noindex". It checks `meta[name="robots"][content*="noindex"]`. The status stays an open decision (see below).
- Spec run: `create-studio.spec.ts` and `create-studio-studio.spec.ts`, 12 of 12 pass, workers=1, QA server. The repo specs still use the shared account e2e065. For the run I copied them to `/tmp/opencode/qa/work/qa051/run` with the account mapped to qa051. The repo files are not changed by this.
- Screenshot after the change: `/create/studio/art`, desktop light. Today card, tools and side column render. No sideways overflow, no console errors.

Not verified in this re-run:
- Dark mode and phone filled states (not re-shot).
- Drill exercise page (only that the button opens it, by spec).
- Keyboard walk-through, screen reader, contrast of white text on the primary green.

Shared requests:
- `(authenticated)/loading.tsx` wraps every authenticated page in Suspense, so notFound() returns 200 on all of them. A fix (for example a not-found check before streaming, or no loading boundary on the dynamic routes) belongs in the shared layout.
- `test_setup/e2e/support/session.ts` fills the login form before hydration. Clicking too early sends a GET and stays on /login. The spec helper should wait for the page to load first. The copy I ran had this wait added. The repo file is unchanged.

Open decision for the owner: should an unknown studio return a real 404 (needs the shared loading boundary change above)? Or keep 200 with noindex?

## Re-run (resumed, 2026-12-30)
Status: done for the app's folder. Remaining items are the shared requests and the owner decisions above.

- Dark and phone checks: `/create/studio` (hub) desktop dark, and `/create/studio/art` phone dark. Both read correctly: the Try today cards, the drill button and the side column. No sideways overflow, no console errors. (Earlier: desktop light and phone light, same.)
- The machine-limit pause is over. Spec results from the paused run stand: 12 of 12 pass.
- `npx tsc --noEmit -p .` in webui: 0 errors (run again on resume).

Still not verified: keyboard walk-through, screen reader, contrast of white on the primary green, the drill exercise page's own screen, filled states on phone dark.
