# Cross-Examine

Route: `/think/cross-examine` (page file `webui/src/app/(authenticated)/think/cross-examine/page.tsx`; `(authenticated)` is a route group and does not appear in the URL).

Catalogue line: "Question three witnesses, find the liar, and tell a lie from an honest mistake." (`docs/APP_CATALOGUE.md`, section Think.)

Page title: "Cross-Examine". Metadata title: "Cross-Examine" with the suffix "Think".

## Summary

Cross-Examine is a logic game about a short story. The AI writes a case (a crime or an incident) with three witnesses. One witness lies and one makes an honest mistake. The app has two modes that reverse the roles:

- **Find the liar**: the learner questions the three witnesses (up to six questions in total), then accuses one witness, names the false sentence, and picks the evidence that breaks it.
- **Be the liar**: the learner invents a cover story for something they did, then answers questions from an AI interrogator. An AI judge says whether the story was caught, doubted, or believed.

Terms used in this folder:

- **Witness**: one of three people in a case. Each has a name, a role, a few openly stated sentences, and an account.
- **Exhibit** (evidence): a piece of evidence with a source and a text. The learner sees some exhibits; the rest are hidden in the answer key.
- **Answer key**: the true facts, the liar, the false sentence, the breaking evidence, and the honest mistake. Kept encrypted; the browser holds it only as an encrypted value until the accusation.
- **Accusation**: the learner's pick of liar, sentence, and evidence, with "Sure", "Fairly sure", or "Guessing".
- **Cracked**: the learner's pick matches the key on liar, sentence, and evidence.

## Where it is reached

- Category navigation: `webui/src/features/navigation/lib/app-categories.ts` lists `/think/cross-examine` under Think.
- Practice tool list: `webui/src/features/practice/lib/cross-examine-tools.ts` links to this route.
- Practice pages registry: `webui/src/features/pages/data/pages.ts` lists `/think/cross-examine`.
- Older address: `webui/src/features/navigation/lib/app-categories.ts` lists `/practice/cross-examine` as an alias of this route. Whether it redirects was read from code only.
- Only URL: `/think/cross-examine`.

## Sub-apps, tabs, and modes

The page has a "Mode" choice with two modes (`webui/src/features/practice/cross-examine/components/CrossExaminePage.tsx`):

- **Find the liar** (`components/FindLiar.tsx`). The learner questions witnesses, then accuses.
- **Be the liar** (`components/BeLiar.tsx`). The learner writes a cover story and answers the interrogator.

Both modes share the case set-up ("Setting", "Level", "New case") from `components/shared.tsx`. Each mode keeps its own saved game. The last mode chosen is kept across visits.

## Access

- The route is in the `(authenticated)` group and uses the shared session component (tool id `practice.cross-examine`, label "interview", picker on).
- In `webui/src/features/practice/cross-examine/actions/index.ts`, only `accuseAction` calls `validateIdentity()`. `newInterviewAction` and `askWitnessAction` do not, and neither do the Be the liar actions in `actions/liar.ts`. Model calls go through `getLlmForCurrentUser()`. This was read from code only and is listed in Open questions.

## Exits and outcomes

- **Find the liar**: the accusation result is one of four outcomes: "Cracked. Right liar, right sentence, right proof.", "Right person, but your proof does not hold.", "You accused someone who only made a mistake.", or "You accused a witness who told it as it was." A sure accusation that is wrong adds "You were sure. That is the costliest kind of error."
- **Be the liar**: the judge's verdict is one of "Caught.", "Not believed. You dodged too many questions.", or "Believed. Your story held."
- **Next case**: starts a new case (after a result).
- **New case** (both modes): a second tap when a case is unfinished ("Tap again to drop this case" or the replace warning).

## Open questions

- Answers are timed in Be the liar (90 seconds per question) and the timer ends the answer as it is; whether the timer is used in a browser was not run.
- The judge and the interrogator can be wrong. The page says "An AI judges this and can be wrong." Whether the output is checked against the key was not found.
- Layout at phone widths and the accusation tray were not run in a browser.
- Whether the case survives a reload is through the saved game in browser or session storage (read from code only).
- The case-creating and question actions do not call `validateIdentity()` directly. They run under the page's sign-in and need the learner's AI settings. Whether the layout's sign-in check covers them was not confirmed.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, external calls.
- [flow.md](flow.md): pages, steps, and the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records, fields, lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Architecture note: `../../webui/architecture.md`.
