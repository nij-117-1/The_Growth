# Steganography Lab

## Summary

Steganography Lab is the app at `/think/codes/stego`, titled "Steganography Lab" on the page. It trains a person to spot and make hidden messages. The Find tab gives a set of eight short messages, some with a hidden message in invisible characters or trailing spaces, and the person calls each one clean or hidden. The Hide in text tab hides a secret in ordinary-looking text. The Hide in picture tab hides a secret in a PNG picture and checks it can be read back. A finished Find set is saved as a score on the person's record for the active master subject. No AI is used.

Terms used in this doc:

- **Set**: one run of eight Find messages, from the first call to the score. A finished set is saved.
- **Call**: the person's verdict on one message, clean or hidden.
- **Lens**: a toggle that shows invisible characters or line endings over the message, to help spot a hidden message.
- **Method**: how a hidden message was made: invisible characters (zero-width), trailing spaces (whitespace), or nothing (clean).
- **Record**: the saved sets for one master subject, with a tally by method.

## Where it is reached

- Navigation board: Think category, "Practise" group, as "Steganography Lab" (`webui/src/features/navigation/lib/app-categories.ts`, line 29).
- The catalogue lists it under "Other (1)", which says "Apps with no category yet". That section is not the placement used by the navigation board. See Open questions.
- URLs:
  - `/think/codes/stego`: the only page of this app. Its three tabs are inside the page, not separate routes.
- Redirects from old addresses: none found for `/think/codes/stego`.
- Linked from: the Codebreaker page (`/think/codes`), which has the "Back to Codebreaker" link back. Not otherwise linked from this page.

## Sub-apps, tabs, and modes

The page has three tabs, labelled "Steganography modes". They are not separate apps.

- **Find hidden**: eight messages, lenses, calls, the score and the record. The default tab.
- **Hide in text**: type a secret; a cover text and the result appear as the person types.
- **Hide in picture**: type a secret; a sample PNG cover is used, or the person picks their own picture, and a check reads the secret back.

The three tabs stay on screen when the person switches, so typed input and a half-done set survive a tab change.

## Access

- The page calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`) and `getMasterSubjectScope(username)`. A signed-out visitor is sent to `/login`.
- Saved sets belong to the signed-in account and to the active master subject. The list is keyed by subject, so switching subjects does not show the other subject's record.
- The Hide tabs work in the browser without saving anything.

## Exits and outcomes

- "Hide one yourself" (after the Find set is scored): switches to the Hide in text tab.
- "Back to Codebreaker": goes to `/think/codes`.
- "Copy result" (text tab) and "Download cover.png" (picture tab): local copy or download only.
- Nothing is sent to another app, and no activity entry is written by this app.

## Open questions

- Placement conflict. The catalogue lists this app under "Other (1)" with no category. The navigation board places it in the Think category, Practise group (`webui/src/features/navigation/lib/app-categories.ts`, line 29). The code follows the navigation board. The catalogue should be updated, or the app moved. Not decided here.
- "New set" in the Find tab discards the current set without a confirm (`webui/src/features/gym/stego/components/FindDrill.tsx`, `restart`). Confirmed by reading; not run. A set that is half done is lost.
- The Find messages are random on each load (`buildFindDrill(8)` on the server, `webui/src/features/gym/stego/lib/drill.ts`). Nothing about the random choice is stored.
- The picture tab reads pictures in the browser. A JPEG or a re-compressed screenshot can destroy the hidden message, as the page warns. The app does not check the format before hiding.
- Layout at phone widths was not run. No build or tests were run.

## Index

- [Architecture](architecture.md): parts, the server and browser split, the record, no AI.
- [Flow](flow.md): the three tabs, the Find set, and the page specification.
- [Design](design.md): layout, patterns, colour roles, interaction rules, exceptions.
- [Data](data.md): the saved set and the record, and the fields of each.
- [Requirements](requirements.md): numbered requirements with status and acceptance checks.
- Shared architecture: [webui architecture](../../../webui/architecture.md).
