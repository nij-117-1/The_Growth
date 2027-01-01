# Steganography Lab: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **STEGO-FR-01**: The Find tab gives eight messages, some with a hidden message and some clean.
  - Status: Built.
  - Acceptance check: the progress strip shows eight cells; the first message has a "Clean" and a "Hidden" call.
  - Source: `webui/src/features/gym/stego/lib/drill.ts` (`buildFindDrill`); `components/FindDrill.tsx`.
- **STEGO-FR-02**: Each call is checked at once, and a wrong call shows a hint for the method.
  - Status: Built.
  - Acceptance check: call "Clean" on a message with invisible characters; the answer line shows the invisible-character hint "Turn on the invisible-character lens. A long run of 0 and 1 marks carries data."
  - Source: `components/FindDrill.tsx` (hint text); `lib/drill.ts` (`kindOf`).
- **STEGO-FR-03**: Two lenses show invisible characters and line endings over the message.
  - Status: Built.
  - Acceptance check: turn on "Invisible characters"; the message shows its hidden marks.
  - Source: `components/FindDrill.tsx` (`lensButton`, `Lenses`); `components/shared.tsx`.
- **STEGO-FR-04**: A finished set is scored and saved for the active subject, and the record shows it.
  - Status: Built.
  - Acceptance check: after eight calls and "See results", "Score saved." shows and the record lists one more set.
  - Source: `components/FindDrill.tsx` (`finish`, `store`); `actions/record.ts` (`saveStegoSetAction`); `lib/store.ts` (`putSet`).
- **STEGO-FR-05**: A failed save can be tried again and keeps the set on screen.
  - Status: Built.
  - Acceptance check: with the save refused, "Your score was not saved. Try again." shows with "Save again"; the results remain.
  - Source: `components/FindDrill.tsx` (`save` state, "Save again").
- **STEGO-FR-06**: The record keeps at most 50 sets per subject, and the other subjects' sets are kept.
  - Status: Built.
  - Acceptance check: with 50 sets for one subject, a 51st drops the oldest for that subject only.
  - Source: `lib/record.ts` (`MAX_SETS`, `addSet`).
- **STEGO-FR-07**: The record for one subject is not shown under another subject.
  - Status: Built.
  - Acceptance check: switch the master subject; the page redraws with the new subject's record.
  - Source: `webui/src/app/(authenticated)/think/codes/stego/page.tsx` (`key`); `lib/record.ts` (`inSetScope`).
- **STEGO-FR-08**: A person can hide a secret in ordinary text, and copy the result.
  - Status: Built.
  - Acceptance check: type "MEET AT NOON"; "What people see" and "What an inspector sees" both show; "Copy result" shows "Copied. Paste it somewhere to see that it looks ordinary."
  - Source: `components/HideText.tsx`; `lib/stego.ts`.
- **STEGO-FR-09**: A person can hide a secret in a PNG picture, download it, and check it can be read back.
  - Status: Built.
  - Acceptance check: with the sample cover, "Hide in this picture" shows "Hidden. Save it as PNG…"; "Check a picture" reads the secret back from the saved PNG.
  - Source: `components/HidePicture.tsx`; `lib/stego.ts`.
- **STEGO-FR-10**: The picture tab warns that a JPEG or a re-compressed screenshot destroys the secret, and reports when no secret can be read.
  - Status: Built.
  - Acceptance check: "No readable hidden message. The picture may be clean, or it was saved as a lossy format." shows for a JPEG with a secret.
  - Source: `components/HidePicture.tsx`.
- **STEGO-FR-11**: "New set" starts a new set of eight messages.
  - Status: Partial.
  - Acceptance check: "New set" gives eight new messages. Known gap: it discards the current set without a confirm, and a set in progress is lost (`components/FindDrill.tsx`, `restart`). Confirmed by reading; not run.
  - Source: `components/FindDrill.tsx`.
- **STEGO-FR-12**: The three tabs keep their typed input when the person switches tabs.
  - Status: Built.
  - Acceptance check: type in "Hide in text", switch to "Find hidden" and back; the text is still there.
  - Source: `components/StegoLab.tsx` (all three panels stay mounted).

## Non-functional

- **STEGO-NFR-01 (accessibility)**: Tabs support arrow keys; panels are labelled by their tabs; the progress strip and the lenses have labels; the save status is text.
  - Status: Built.
  - Acceptance check: move between the three tabs with the arrow keys; each panel is named by its tab.
  - Source: `components/StegoLab.tsx` (`onKeys`, `aria-labelledby`); `components/FindDrill.tsx` (`aria-label`).
- **STEGO-NFR-02 (privacy)**: The saved set holds counts only; no message text and no typed secret is saved.
  - Status: Built.
  - Acceptance check: the saved set's fields are the id, time, kinds counts and subject only.
  - Source: `lib/record.ts` (`StegoSetSchema`, `scoreSet`).
- **STEGO-NFR-03 (no AI)**: No model is called.
  - Status: Built.
  - Acceptance check: no AI call in the stego feature.
  - Source: `webui/src/features/gym/stego/`.
- **STEGO-NFR-04 (retention)**: Sets are kept up to 50 per subject; no time-based deletion was found.
  - Status: Unknown.
  - Acceptance check: a written retention rule exists, or the owner confirms one.
  - Source: `lib/record.ts`; `lib/store.ts`.
- **STEGO-NFR-05 (language)**: All text is English.
  - Status: Built.
  - Acceptance check: the on-screen text is English.
  - Source: `components/`.
- **STEGO-NFR-06 (placement)**: The app is shown under the Think category, Practise group, in the navigation board; the catalogue lists it under Other.
  - Status: Partial.
  - Acceptance check: the navigation board and the catalogue agree on one category.
  - Source: `webui/src/features/navigation/lib/app-categories.ts` (line 29); `docs/APP_CATALOGUE.md` (section "Other (1)").
