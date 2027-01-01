# Signal Desk

## Summary

Signal Desk is the app at `/think/codes/signals`. It shows a set of eight short messages. Some hide a code and some are ordinary. The person judges each one as clean or coded, then marks the whole set. The app shows how many were judged correctly, what each message was, and why. The record keeps a running count of codes caught and false alarms. No AI is used. The messages come from fixed rules and ready-made scenes, built from a seed, so the server can mark a set without sending the key to the browser.

Terms used in this doc:

- **Set**: eight messages, built from one seed at one level. A set has three to five coded messages, one clean routine report, and the rest clean decoys.
- **Slip**: one message in the set, shown as a numbered button (#1 to #8) in a row at the top of the desk.
- **Verdict**: the person's judgement on a slip: "clean", "coded", or "open" (not yet judged).
- **Test bench**: a side panel that runs a test (for example "Read backwards" or "Shift back") on the message on screen. It shows the result only. It does not mark the message.
- **Level**: one of three levels, 1 "Concealment", 2 "Letter substitution", 3 "Symbol systems". Each level uses a different set of codes (see the data file).
- **Record**: the running totals across all marked sets: codes caught, codes missed, false alarms, clean passed, and the latest sets.

## Where it is reached

- Navigation board: Think category, "Practise" group, `/think/codes/signals` (`webui/src/features/navigation/lib/app-categories.ts`, line 29).
- Navigation index: "Signal Desk" under "Mind Gym" (`webui/src/features/navigation/lib/nav-index.ts`, line 172).
- Codebreaker: the header link "Signal Desk" with "Coded message or clean?" (see [Codebreaker](../codebreaker/README.md)).
- Page metadata title: "Signal Desk | Mind Gym".
- URLs:
  - `/think/codes/signals`: the only page of this app.
- Back link on this page: "Back to Codebreaker", to `/think/codes`.
- Redirects: none for this page in `webui/next.config.ts`.
- The Think hub page (`webui/src/app/(authenticated)/think/page.tsx`) does not link to it. The catalogue line (`docs/APP_CATALOGUE.md`, line 51) gives the purpose: "Sort messages into clean or coded, and see your misses and false alarms."

## Sub-apps, tabs, and modes

This app has no tabs. Its parts on one screen are:

- **Set start card**: the level choice (three radio cards) and the "New set of 8" button. Sits beside the record on wide screens.
- **Example**: a closed disclosure "Example: clean or coded?". Open when nothing has been marked yet.
- **Desk** (judging): the row of eight slips, the open message with the "Clean" and "Coded" buttons, the "Mark the set" button, and the test bench.
- **Review** (after marking): the score, the advice line, the tallies, the next-set buttons, and the list of all eight messages with their reasons.
- **Record panel**: the rates, the latest sets chart, and the "Caught by code" list. Beside the set start card, and beside the review.

## Access

- The page is in the authenticated area. It reads the signed-in username with `validateIdentity()` (`webui/src/app/(authenticated)/think/codes/signals/page.tsx`).
- The set-making and marking actions call `validateIdentity()` again. The owner comes from the server (`webui/src/features/gym/codes/signal-actions.ts`).
- A sealed set can only be marked by the account that made it. Another account gets "This set belongs to another account. Start a new set."

## Exits and outcomes

- **Back to Codebreaker**: a link to `/think/codes` in the header.
- **New set of 8**: the start button. Makes a set at the chosen level.
- **Next set at level {n}** / **Try level {n}: {title}**: on the review. The second is shown only when every message was right and a higher level exists.
- **Change level** (on the review): returns to the start card.
- **New set** and **Change level** (on the desk): with judgements in the set, each asks for a confirm that names the count ("Discard {n} judged and start a new set" or "choose a level"). Without judgements, they act at once.
- **Keep this set**: cancels the confirm.

Outcome of a marked set: the set is counted once, and the record, the practice log, and the dated result are written. A set that was already counted is not counted again. The review shows "{n} of 8 judged correctly", with the advice line.

## Open questions

- Phone and tablet layout was not run in a browser. Checked by reading only.
- The keyboard shortcuts 1 (clean) and 2 (coded) were read in the code. They work only while focus is inside the desk. Not run in a browser.
- The ten decoy messages and the ready-made scenes were read by their count and rules in the code. Their full text was not reviewed for every case.
- The "Caught by code" list and the latest-sets chart were read in the code. Their appearance at real data sizes was not checked.
- Whether a set left open in this browser survives a change of device was not checked. The code says it is kept in this browser.

## Index

- [Architecture](architecture.md): the parts, the sealed set, the server and browser split.
- [Flow](flow.md): the one page, its states, and its actions.
- [Design](design.md): layout, patterns, colour roles, exceptions.
- [Data](data.md): the open set in this browser, the sealed token, and the record.
- [Requirements](requirements.md): numbered requirements with status and source.
- Related: [Codebreaker](../codebreaker/README.md), [Steganography Lab](../../other/steganography-lab/README.md), [Think Drills](../think-drills/README.md).
- Webui architecture: [webui architecture](../../../webui/architecture.md).
