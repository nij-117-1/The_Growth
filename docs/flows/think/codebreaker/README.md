# Codebreaker

## Summary

Codebreaker is the case-file app at `/think/codes`. The person reads an intercepted message, names the code it was written in, decodes it on a worksheet, and checks the answer. Cases come in three levels (concealment, letter substitution, symbol systems) and seven codes. A case is either written by the AI or taken from a fixed set of ready-made cases. After the first check or the first request for the solution, an AI debrief is available on request.

Terms used in this doc:

- **Case**: one intercepted message, with a sender, a short scene, and the encrypted text. The case is sealed on the server. The browser cannot read the plain message.
- **Method**: the code used to hide the message. Seven methods are listed in the code: "Reversed text", "First-letter message", "Caesar shift", "Atbash (A↔Z)", "Letter numbers (A=1)", "Morse code", and "Polybius square".
- **Level**: one of three levels. Level 1 "Concealment", level 2 "Letter substitution", level 3 "Symbol systems".
- **Clean solve**: the right method and the right message, with at most one hint.
- **Codebook**: the record on the side of the page. It shows progress for each method, grouped by level.
- **Worksheet**: a grid under the encrypted text with one box for each distinct symbol. Typing a letter fills every copy of that symbol.
- **Cipher bench**: a side panel of test tools (shift tester, letter counts, alphabet table, 5×5 letter grid).

## Where it is reached

- Navigation board: Think category, "Practise" group, `/think/codes` (`webui/src/features/navigation/lib/app-categories.ts`, line 29).
- Navigation index: "Codebreaker" under "Mind Gym" (`webui/src/features/navigation/lib/nav-index.ts`, line 171).
- Think hub: "Codebreaker", in the "Reason it out" group (`webui/src/app/(authenticated)/think/page.tsx` list). See [Think Drills](../think-drills/README.md).
- Page metadata title: "Codebreaker | Mind Gym".
- URLs:
  - `/think/codes`: the only page of this app.
  - `/think/codes/signals`: Signal Desk, a sibling app, linked from this page. See [Signal Desk](../signal-desk/README.md).
  - `/think/codes/stego`: Steganography Lab, a sibling app, linked from this page. See [Steganography Lab](../../other/steganography-lab/README.md).
- Redirects: none for this page in `webui/next.config.ts`.

## Sub-apps, tabs, and modes

This app has no tabs. Its parts are:

- **Starter card**: the level choice and the two ways to open a case: "New AI case" and "Ready-made case".
- **Worked example** (no case open): a sample worksheet with three letters filled in. Never recorded.
- **Case card**: the sender, the scene, the encrypted text, and the worksheet.
- **Answer form**: the method chips, the decoded message, the optional reason, the hints, and the check buttons.
- **Result card**: the verdict, the solution steps, the level change, the next case, and the AI debrief.
- **Cipher bench**: the test tools beside the case.
- **Codebook**: the record, beside the case.
- **Related code practice**: links to Signal Desk and Steganography Lab.

## Access

- The authenticated area checks sign-in first.
- The page reads the signed-in username with `validateIdentity()` (`webui/src/app/(authenticated)/think/codes/page.tsx`).
- Every case action checks the sealed case's owner against the signed-in person. A case that belongs to another account is refused with the same message as a damaged case.
- The AI actions (case writing and debrief) use the person's AI settings through `getLlmForCurrentUser`.

## Exits and outcomes

- **Next AI case** / **Next ready-made case**: after a closed case, opens a new case of the same kind (AI or ready-made).
- **Signal Desk** and **Steganography Lab**: links in the header, to the sibling apps.
- **Debrief**: not an exit, but an AI reply on the result card.
- **Codebook**: the record updates after each counted check.

Outcome of a case: the check is recorded once per case (the first check or the first request for the solution). The record counts first checks only. Level moves are shown on the result card: "You moved up to level {n}" or "Your level is now {n}".

## Open questions

- Phone and tablet layout was not run in a browser. Checked by reading only.
- Whether "Stop waiting" exists on this page was not checked; the busy line shows the step name (for example "Writing your case…" or "Checking…").
- The ready-made cases (ten scenes) were checked by their count in the code only. Their text was not read in full.
- The wording of the AI scene rules (`messageRule`, `checkScene`) was read by name. Their exact limits were not checked against a run.
- The work saved in the browser is keyed by the account name. Whether another device can see it was not checked; the code says it is in this browser.

## Index

- [Architecture](architecture.md): the parts, the sealed case, the server and browser split, the AI calls.
- [Flow](flow.md): the one page, its states, and its actions.
- [Design](design.md): layout, patterns, colour roles, exceptions.
- [Data](data.md): the progress record, the case in this browser, and the log entries.
- [Requirements](requirements.md): numbered requirements with status and source.
- Related: [Signal Desk](../signal-desk/README.md), [Steganography Lab](../../other/steganography-lab/README.md), [Think Drills](../think-drills/README.md).
- Webui architecture: [webui architecture](../../../webui/architecture.md).
