# Choose a skill: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/work/career/choose/page.tsx`. Calls `validateIdentity()` and then renders the shell with the chooser inside.
- **Shell**: `webui/src/features/career/components/CareerShell.tsx`, shared with the job board and the CV page.
- **Loading state**: `webui/src/app/(authenticated)/work/career/loading.tsx`, which also covers this page.
- **Chooser (client component)**: `webui/src/features/career/components/Chooser.tsx`. Holds the answers in local state, shows the three ideas, the "Not this one" buttons, the "Start over" button and the folded demand-and-pay card.
- **Idea list and ranking**: `webui/src/features/career/lib/chooser.ts`. Holds the four interests, the twelve ideas and the ranking (`rankOptions`, `choose`).
- **Screen rules**: `webui/src/features/career/lib/chooser-view.ts`. Picks the three ideas after "Not this one" and writes the reasons for each idea (`pickIdeas`, `reasonsFor`).
- **Shared style**: the select style constant `SELECT` is imported from `webui/src/features/career/components/Targets.tsx`. This ties the chooser to the job board's jobs component.
- **Tests**: `webui/src/features/career/lib/chooser.test.ts` and `chooser-view.test.ts` cover the ranking and the reasons.

## Server and browser split

- The server does one thing: confirm the person is signed in.
- Everything else runs in the browser. Answers, skipped ideas and the ideas shown are kept in local state and recalculated with the same rules each time an answer changes.
- Why it matters: the rules are pure and the same answers always give the same ideas and reasons. No data leaves the browser.

## Request flow

```
Browser → /work/career/choose (server page) → validateIdentity → rendered shell and chooser
Browser → tick an answer → pickIdeas (browser) → three ideas and reasons, updated in place
Browser → "Not this one" → skipped list grows → the next best idea takes its place
Browser → "Start over" → all answers and skipped ideas cleared
```

## Connections to other apps

- [Job board](../job-board/README.md): same shell; the demand-and-pay card links back to it.
- The job board's skill rows link to practice tools (for example Negotiation or Extempore). This page does not link to those.

## AI and external calls

- No AI call. No server action beyond the sign-in check.
- External links (new tab, no data sent by the page): O*NET OnLine (US), Occupational Outlook Handbook (US), National Careers Service (UK).
- **eu-compliance-review**: not needed for this page, because no personal data is entered or stored.
