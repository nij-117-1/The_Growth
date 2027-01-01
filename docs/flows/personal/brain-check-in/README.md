# Brain check-in

## Summary

The Brain check-in is a short self-test, about five minutes, that a person repeats about once a month to compare their own memory, speed and reasoning over time. It has four parts in a fixed order: word recall, digit span, matching speed and reasoning. Scores are compared only with the person's own earlier check-ins. The page says it is not an IQ test and not a medical or diagnostic test.

Terms used in this folder:

- **Check-in**: one complete run of the four parts, saved as one result.
- **Baseline**: the person's own latest scores, with trend bars and a suggested next date.
- **Part**: one of the four tasks. A part can be skipped; a skipped part is not compared.
- **Suggested next check-in**: the saved date plus 30 days. It is a suggestion, not a streak.

## Where it is reached

- Navigation board: Personal category, **Brain Check-in** (`/personal/brain-check-in`). The Personal category is listed in the Dashboard Overview only.
- Also shown in the "Yours" group of the sidebar as "Check-in", which links to the same address (`webui/src/config/navigation-areas.ts`).
- URL: `/personal/brain-check-in`. Page title: "Brain check-in | Test yourself".
- Old addresses (permanent redirects in `webui/next.config`): `/gym/check` and `/test-yourself/brain-check-in`, both to `/personal/brain-check-in`.

## Sub-apps, tabs, and modes

- No tabs. The page has a linear flow with four parts, a results view, a history list and a "How the check-in works" panel.
- **Part 1 of 4: Word recall** (shares the parent's data).
- **Part 2 of 4: Digit span** (shares the parent's data).
- **Part 3 of 4: Matching speed** (shares the parent's data; has an untimed practice first).
- **Part 4 of 4: Reasoning** (shares the parent's data; uses the shared Think puzzle generators).
- **History** (inside the results, collapsed): lists every saved check-in, newest first, with **Delete history**.

## Access

- Sign-in is required. The page and the save action call `validateIdentity()`, so each person sees and changes only their own results.
- The save action is a server action; the browser sends the four scores and a generated run id.

## Exits and outcomes

- **Save** writes one result to the person's check-in history, writes a practice log line and an activity entry ("Brain check-in", Mind area, measured proof).
- **Stop check-in** (two taps to confirm) leaves the run unsaved.
- **Delete history** (confirmed in a dialog) removes every saved check-in.
- The activity entry links to the Activity log (see [../activity-log/README.md](../activity-log/README.md)).

## Open questions

- The check-in's item generators (`features/gym/think/`) are shared with other apps. This folder documents only how the check-in uses them.
- Layout on phones and the keyboard behaviour of the matching part were checked by reading code, not by running the page.
- The text "Your scores are one baseline for you across all your skills" is shown in "How the check-in works". Whether it is a rule or a statement of intent was not checked beyond the code.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, connections.
- [flow.md](flow.md): the page steps and each part's screens.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the stored check-ins and the practice log line.
- [requirements.md](requirements.md): numbered requirements with status and source.

Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md).
