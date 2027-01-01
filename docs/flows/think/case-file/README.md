# Case File

Route: `/think/deduction` (page file `webui/src/app/(authenticated)/think/deduction/page.tsx`; `(authenticated)` is a route group and does not appear in the URL).

Folder name: `case-file` (the catalogue calls it Case File; the route is `/think/deduction`).

Catalogue line: "Train deduction: judge what cluttered evidence really shows, and pin your proof." (`docs/APP_CATALOGUE.md`, section Think.)

Page title: "Case File". Metadata title: "Case File" with the suffix "Think".

## Summary

Case File gives the learner a case made of "scraps" (short pieces of evidence, some of which are clutter). The case has several claims, for example "Sam left the office before 17:30 on Tuesday." For each claim the learner chooses how sure the scraps let them be ("Proven", "Likely", or "Not shown"), then pins the scraps that prove it, then checks. The app says whether the verdict was too strong, too cautious, or right, and whether the proof was complete. At the end of the case, the app gives one line of advice about the learner's habit.

The first case is a hand-written sample ("The late train") that uses no AI. Later cases are written by an AI model and are checked by a second reader before they are shown.

Terms used in this folder:

- **Scrap**: one piece of evidence, with a source and a text. Some scraps are clutter.
- **Claim**: a statement about the case, with a verdict and a list of the scraps that prove it.
- **Verdict**: "Proven" (nothing else explains the scraps), "Likely" (the best explanation, but another is still reasonable), or "Not shown" (the scraps do not support it).
- **Pin**: the learner's mark on a scrap that they think proves the claim.
- **Clean deduction**: the verdict and the pins both match the key.
- **Answer key**: the correct verdict and proof for each claim (shown after the learner checks).

## Where it is reached

- Category navigation: `webui/src/features/navigation/lib/app-categories.ts` lists `/think/deduction` under Think.
- Think hub: `webui/src/app/(authenticated)/think/page.tsx` lists "Case File" with the blurb "Work out what cluttered evidence really shows." in the group "Reason it out".
- Practice tool list: `webui/src/features/practice/lib/deduction-tools.ts` links to this route.
- Practice pages registry: `webui/src/features/pages/data/pages.ts` lists `/think/deduction`.
- Older address: `webui/src/features/navigation/lib/app-categories.ts` lists `/practice/deduction` as an alias of this route. Whether it redirects was read from code only.
- Only URL: `/think/deduction`.

## Sub-apps, tabs, and modes

There are no tabs or modes. The page has one view:

- **Case view** (`webui/src/features/practice/deduction/components/CaseFilePage.tsx`): the case set-up ("Theme", "Level", "New case"), the sample or generated case with its scraps, and the claim panel (verdict, pins, check, next claim). "Earlier cases in this session" is a collapsed list.

## Access

- The route is in the `(authenticated)` group and uses the shared session component (tool id `practice.deduction`, label "deduction", picker on).
- The server action (`webui/src/features/practice/deduction/actions/index.ts`, `newCaseAction`) does not call `validateIdentity()`. It calls the learner's model through `getLlmForCurrentUser()`. Read from code only; see Open questions.

## Exits and outcomes

- **Check my deduction**: locks the claim and shows the outcome. The outcome is one of:
  - "Clean deduction."
  - "You jumped too far." (the verdict was stronger than the key)
  - "You were too cautious." (the verdict was weaker than the key)
  - "Right verdict, but your proof is missing a key scrap." (right verdict, proof incomplete)
  - "Right verdict, though you pinned more than was needed." (right verdict, extra pins)
- **Next claim**: moves to the next claim.
- **Start another case**: after the last claim, starts a new case. The finished case is added to "Earlier cases in this session (n)".
- **New case** (header area): a second tap ("Tap again to drop this case") when a case is in progress.
- **Habit line**: after the last claim, one line of advice from all outcomes, for example "You tend to jump too far. Before choosing, ask what else could explain the scraps." or "Every deduction was clean. Try a harder level."

## Open questions

- Whether a case in progress survives a reload depends on the saved game (`practice.deduction.game.v1`, via the browser or the session). Read from code only.
- The AI-written case is checked by a second reader (the solver). Whether a case that passes could still be wrong was not tested.
- Layout at phone widths (the scraps list is placed after the claim panel on small screens) was not run in a browser.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, external calls.
- [flow.md](flow.md): pages, steps, and the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records, fields, lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Architecture note: `../../webui/architecture.md`.
