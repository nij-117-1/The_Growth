# Bias Trainer

## Summary

Bias Trainer is the app at `/think/bias`. The person reads a short scenario in their own field (for example "Trading"), writes a gut answer before seeing the explanation, then reveals the trap. The person then says whether the trap pulled their answer ("Yes, it got me") or whether they saw through it ("No, I saw through it"). Each answered round is kept in a personal record, which shows how often each bias was seen through.

Terms used in this doc:

- **Bias**: one of five thinking shortcuts the app trains: anchoring, availability, confirmation, sunk cost, framing. Shown as "Anchoring", "Availability", "Confirmation", "Sunk cost", "Framing".
- **Scenario**: the situation text the person reads before answering. Made by the AI, or a written example.
- **Gut answer**: the first thing the person would do or say, typed before the reveal.
- **Round**: one scenario from start to the saved verdict. Only rounds with a gut answer, or with a verdict, are kept in the record.
- **Seen through**: the person judged that the trap did not pull their answer.
- **Hidden bias**: the "Surprise me" choice. The bias is picked, but not shown, so the person can try to name it.

## Where it is reached

- Navigation board: Think category, "Start here" group, `/think/bias` (`webui/src/features/navigation/lib/app-categories.ts`, line 26).
- Navigation index: "Mind Gym" entry "Bias Trainer" (`webui/src/features/navigation/lib/nav-index.ts`, line 170).
- Think hub: "Bias Trainer", in the "Reason it out" group (`webui/src/app/(authenticated)/think/page.tsx` list). See [Think Drills](../think-drills/README.md).
- Page metadata title: "Bias Trainer | Mind Gym".
- URLs:
  - `/think/bias`: the only page.
- Redirects: none in `webui/next.config.ts` for this page.

## Sub-apps, tabs, and modes

This app has no tabs. It has four working modes on the same screen:

- **Give me a scenario** (AI): writes a scenario for the person's field, with the chosen bias or a hidden one.
- **Play a written example** (no AI): opens one of five written examples, one for each bias. Sends nothing to the model. The examples are not the person's own and are labelled "Written example".
- **Review** (from the record): reopens a past round on the same screen, to read it or change its verdict. Shares the same design.
- **Change field or bias**: returns to the set-up form, and clears the open round without saving it.

## Access

- The authenticated area checks the sign-in first.
- The page reads the signed-in username with `validateIdentity()` and the active master subject with `getMasterSubjectScope()` (`webui/src/app/(authenticated)/think/bias/page.tsx`).
- The save and delete actions call `validateIdentity()` again, and read the master subject scope on the server (`webui/src/features/practice/bias-inoculator/actions/record.ts`).
- The AI scenario action uses the person's own AI settings, through `getLlmForCurrentUser` (`webui/src/features/practice/bias-inoculator/actions/generate.ts`).

## Exits and outcomes

- **Next scenario** (AI) or **Another example** (written): writes or opens the next scenario. For "Another example", an untried bias comes first.
- **Back to training**: on a reviewed round, returns to the set-up form.
- **Change field or bias**: returns to the set-up form.
- **Copy** and **Download** on a revealed round: copy or download the round as text. This is a shared control.
- **Delete** on a past round: two taps (see `flow.md`).

Outcome of a round: the verdict is saved to the record. The record shows how many rounds of each bias were seen through. "Worth practising next" is the bias tried least often, or never tried.

## Open questions

- Phone and tablet layout was not run in a browser. Checked by reading only.
- The written examples were checked by their keys only (one per bias). Their text was not read line by line.
- Whether the "Worth practising next" suggestion updates after a save was read from the code, not run.
- The "Copy" and "Download" result controls are shared with other apps. Their behaviour was read, not run.
- The time of each saved round is set in the browser before it is sent (see `architecture.md`). Whether this matters for the record's order was not checked beyond the sort order in the code.

## Index

- [Architecture](architecture.md): the parts, the server and browser split, the AI call.
- [Flow](flow.md): the one page, its stages, and its actions.
- [Design](design.md): layout, patterns, colour roles, exceptions.
- [Data](data.md): the round record, the draft, and where they are stored.
- [Requirements](requirements.md): numbered requirements with status and source.
- Related: [Think Drills](../think-drills/README.md), [Puzzles](../puzzles/README.md), [Case File](../case-file/README.md), [Cross-Examine](../cross-examine/README.md).
- Webui architecture: [webui architecture](../../../webui/architecture.md).
