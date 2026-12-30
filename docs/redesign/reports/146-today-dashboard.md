# 146 Today dashboard (/dashboard, Overview mode)

## Goal
Answer "what should I do today, and am I getting anywhere?" for the signed-in person, in one screen. Users: anyone who opens the app first. Actions: start the next step, work through today's list, set or change the goal, pick a skill, or open a place.

## Is it achieving it?
Partly. The Next step and Today's list are there, but the answer sat below a motivation card, a goal card and a stack of about ten sections. On a 1366 screen the page was about 1870px tall, and on a 390 phone the next step came after roughly 1000px of content. The "More" grid repeated the navbar's More menu and the Quick actions. Some empty states gave no example.

## What was wrong
- The motivation quote was a large card at the top, pushing the next step down.
- "More" (five places) repeated the navbar and sat as a full section at the bottom.
- The "My skills" and "Goals" empty states did not show a concrete example.
- Note: `features/today` TodayPanel (next step and today's list) is also used by `/personal/log`, so I did not change it.

## What changed
- New `features/dashboard/components/DailyQuote.tsx`: the quote is one line with a left rule, under the greeting. Same quote API and Suspense boundary.
- `OverviewDashboard.tsx`: uses DailyQuote; "More places (5)" is a native `<details>`, closed by default, with the same five links. Adopted-design comment added above the component.
- `SkillStatusPanel.tsx`: empty copy now gives an example ("for example Spanish or Thai boxing").
- `PromisesSection.tsx`: empty copy gives an example ("Run 5 km by June").
- `test_setup/e2e/specs/dashboard.spec.ts`: the "More" heading check now looks for "More places".
- Removed from view (not from the code): the motivation card's heading and card border, and the always-open More grid. Every link is still in the grid, which opens with one tap, and in the navbar's More menu.
- Unchanged: the By skill view (not mine), MotivationQuote (used by By skill), TodayPanel, AssistantBox, HowNow, StatusWindow, BodyTodayCard, Quick actions, Explore by goal, Pending tasks, Goals.

## Verified
- `npx tsc --noEmit -p .` from `webui/`: no errors.
- Screenshots (QA account qa146, after the QA sync), light and dark, at 1366 and 390: no sideways scrolling, no console errors. Desktop is about 1700px tall, down from about 1870px. On phone the next step now sits near the top.
- Playwright `e2e/specs/dashboard.spec.ts`, three runs against the QA server. Best run: 2 passed, 4 failed. The failures were sign-in redirects back to /login (20s timeout, slow first compile), a click whose URL did not change (By skill toggle), and the "with a skill" tests not finding the search box or the Coach heading (their fake-skill setup through /skills). None of these failing paths touch the Overview code I changed. I did not fully pass this spec. The "Next" button selector in its helper was made exact to fix a clash with the Next.js dev-tools button.

## Not verified
- Filled states: no skills, tasks or promises were seeded in qa146, so the skill rows, task rows and goal text were not seen on screen. These parts did not change.
- Opening and closing "More places" with keyboard and screen reader was not walked through by hand.
- Contrast was checked by eye only, not measured.
- Phone layout of the one-line quote with a long quote (three or more lines) was not checked.

## Shared requests
- `features/today/components/TodayPanel.tsx`: the Next step card could use a size one step smaller on phones. It is shared with `/personal/log`, so I did not change it.

## Open decisions for the owner
- Should the "More places" grid stay collapsed on desktop, or stay open there? It is collapsed on all sizes now.
- Should the Set my goal card and the Next step card be merged into one card when there is no goal? Both are primary-weight right now.

## Re-run (2026-12-30)
- Account: `dashboard.spec.ts` now signs in as qa146 and checks "Welcome back, qa146." It used e2e085, which does not exist on QA.
- Result: 6 of 6 pass (22 s, one worker). The earlier sign-in timeouts and the By skill click did not recur. The "with a skill" tests create "Fake Gardening" on qa146 through /skills, as the spec's own setup.
- Screenshots: desktop light at 1366 and phone dark at 390 (qa146 now has the fake skill and no tasks or promises). No sideways scroll, no console errors. On phone the Next step sits near the top.
- Not re-shot: phone light.
- Not verified: filled task, promise and goal rows; keyboard and screen reader for "More places"; a three-line quote on phone; contrast measured.
- Shared request still open: TodayPanel Next step size on phones.
