# Feeling patterns

## Summary

A read-mostly page that shows what has been counted from the person's own feeling records. It shows which calm skill has helped most, how many check-ins are needed before patterns appear, the most common feelings and needs, and how strong feelings have been over the last four weeks. The person can also write a weekly note about themselves and rate how they see themselves once a month.

Nothing on this page uses AI. The counts are made on the server from what the person saved.

**Naming:** the catalogue and the search index call this app "Feeling patterns". The page's own title and the Feel tile call it "What helps me". This document uses "Feeling patterns" for the app and quotes the page title where it appears on screen.

Terms used in this app:

- **Calm moment:** a saved two-minute action (or a wait) with the strength before and after. See `../emotion-check-in/README.md` and `../wait-ten-minutes/README.md`.
- **Tried:** the number of times a calm skill was used. **Better:** the number of those times the strength went down.
- **Pattern:** a count made from at least 10 check-ins (the minimum is shown on screen).
- **Self-rating:** five statements about how the person sees themselves, each answered on a five-step scale, once a month.

## Where it is reached

- **Route:** `/personal/feel/patterns`. The folders `(authenticated)`, `personal`, and `feel` are not in the URL.
- **Feel page tile:** "What helps me", with the blurb "Your patterns and monthly self-rating.". Source: `webui/src/app/(authenticated)/personal/feel/page.tsx`.
- **From the check-in screen:** "See what helps me" after a save.
- **From other Feel screens:** the "What helps me" links in the shared "how now" component (`HowNow.tsx`), the breathing screen (`Breathing.tsx`), and the "your record" component (`YourRecord.tsx`) in `webui/src/features/gym/feel/components/`.
- **Navigation:** the search index lists "Feeling patterns" under "Mind Gym" (`webui/src/features/navigation/lib/nav-index.ts`). The description is in `page-descriptions.ts`, and the personal category in `app-categories.ts`.
- **Old addresses:** `/gym/feel/:path*` redirects to `/personal/feel/:path*` (see `webui/next.config.ts`).

## Sub-apps, tabs, and modes

- None as tabs. The page has three cards in the left column and one in the right: "What usually helps you", "Check-in patterns", "This week: what did you notice about yourself?", and "Monthly self-rating".

## Access

- Signed-in people only. The page calls `validateIdentity` (`webui/src/features/identity/lib/auth-guard.ts`) and reads only that person's data. A signed-out visitor is sent to `/login`.
- Saves and deletes run as server actions that check the session again.

## Exits and outcomes

- **Check in now** (and "Check in") goes to `/personal/feel/check-in`.
- **Start on Feel** (empty state) goes to `/personal/feel`.
- **Back to Feel** (shared back link) goes to `/personal/feel`.
- **The activity log** link in the footer goes to `/personal/log`.
- Saving a note shows "Saved."; saving a rating shows "Saved.".
- Nothing is sent to an AI model.

## Open questions

- **Name mismatch:** the catalogue says "Feeling patterns", while the page title and the Feel tile say "What helps me". The two names are kept as the code has them.
- **Weekday counts use UTC.** The code's own comment says weekdays are counted in UTC, so the "comes most often on" line can differ for people far from UTC. Not changed here.
- **Pattern threshold:** patterns need 10 check-ins. The number is a code constant.
- **Phone layout** (the cards stack below the large breakpoint) was not run in a browser.

## Index

- `architecture.md`: the parts, the server split, and the request path.
- `flow.md`: the page, its states, and its on-screen text.
- `design.md`: layout on desktop and phone, colour roles, and interaction rules.
- `data.md`: the moments, ratings, notes, and check-ins this page reads and writes.
- `requirements.md`: numbered requirements with status and checks.

Related apps: [Emotion check-in](../emotion-check-in/README.md), [Wait ten minutes](../wait-ten-minutes/README.md), [Bounce back](../bounce-back/README.md), [Activity log](../activity-log/README.md).
